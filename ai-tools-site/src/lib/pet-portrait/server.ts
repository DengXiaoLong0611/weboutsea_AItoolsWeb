import 'server-only';
import { createClient } from '@supabase/supabase-js';
import sharp from 'sharp';
import { createHash, createHmac, timingSafeEqual, randomUUID, randomBytes } from 'node:crypto';
import { BailianRejectedError, editPetPhoto, getBailianConfig } from '../pet-photo/bailian';
import { screenGenerationPrompt } from '../creem/moderation';
import { debitGeneration, GenerationCreditsError, generationCreditsEnabled, reverseGeneration, type GenerationAuthorization } from '../creem/generation-credits';
import { createVisitorIdentity, type CreditReservation } from '../pet-photo/credits';
import { drawingCredits } from '../pet-photo/credit-store';
import { supabaseFetch } from '../supabase/transport';
import { portraitWatermark } from './watermark';
import { customizedPortraitPrompt, isScene, portraitPrompt, portraitRequestLimit, priceInCents, referenceRoles, scenes, type Scene } from './catalog';

export const visitorCookie = 'pet_portrait_gallery';
const imageLimit = 1_800_000;
const maxProviderBytes = 16 * 1024 * 1024;

export class PortraitError extends Error {
  constructor(public code: string, public status: number) { super(code); }
}

export type PortraitJob = {
  id: string;
  scene: Scene;
  status: 'uploading' | 'queued' | 'processing' | 'completed' | 'failed';
  retryCount: number;
  errorCode?: string;
  canRetry?: boolean;
};

export function portraitStore(token?: string) {
  return createPortraitStore(token);
}

function createPortraitStore(token?: string, workerVisitor?: string) {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const secret = process.env.PET_PORTRAIT_COOKIE_SECRET || process.env.DRAWING_COOKIE_SECRET;
  const dailyLimit = Number(process.env.PET_PORTRAIT_DAILY_LIMIT ?? 30);
  if (process.env.PET_PORTRAIT_ENABLED !== 'true' || !base || !key || !secret || secret.length < 32 ||
    !Number.isSafeInteger(dailyLimit) || dailyLimit < 1 || new URL(base).protocol !== 'https:') {
    throw new PortraitError('unavailable', 503);
  }
  const config = getBailianConfig();
  const visitor = createVisitorIdentity(secret)(token);
  if (workerVisitor) visitor.id = workerVisitor;
  const db = portraitDatabase(base, key);
  const bucket = db.storage.from('pet-portraits');
  const path = (scene: Scene, kind: 'preview' | 'full') => `${visitor.id}/${scene}-${kind}.jpg`;

  return {
    visitor,
    async previewRemaining() {
      const { count, error } = await db.from('pet_portrait_attempts').select('visitor', { count: 'exact', head: true }).eq('visitor', visitor.id);
      if (error || count === null) throw new PortraitError('trialUnavailable', 503);
      return Math.max(0, 3 - count);
    },
    async unlockPreview(scene: Scene, userId: string, authorize: (prompt: string, reference: string) => Promise<GenerationAuthorization>, expectedAmount: 1 | 5 = 1) {
      const found = await db.from('pet_portrait_jobs').select('id,prompt,parameters')
        .eq('visitor', visitor.id).eq('scene', scene).eq('status', 'completed')
        .gt('expires_at', new Date().toISOString()).maybeSingle();
      if (found.error) throw new PortraitError('unavailable', 503);
      const job = found.data;
      if (!job || (job.parameters?.guestPreview !== true && job.parameters?.galleryPreview !== true)) {
        throw new PortraitError('selection', 400);
      }
      let authorization = job.parameters.generationCredits as GenerationAuthorization | undefined;
      const reference = `portrait-unlock:${job.id}`;
      if (!authorization) {
        // Check the original still exists before reserving a payment.
        await this.download(scene);
        const approved = await authorize(job.prompt || portraitPrompt(scene), reference);
        const claimed = await db.from('pet_portrait_jobs').update({
          parameters: { ...job.parameters, generationCredits: approved },
        }).eq('visitor', visitor.id).eq('id', job.id).eq('status', 'completed')
          .is('parameters->>generationCredits', null).select('id');
        if (claimed.error) throw new PortraitError('unavailable', 503);
        if (!claimed.data?.length) throw new PortraitError('unlockPending', 409);
        authorization = approved;
      }
      if (authorization.userId !== userId) throw new PortraitError('selection', 403);
      if (/^cct_[A-Za-z0-9]+$/.test(job.parameters?.creditDebitId ?? '')) return;
      // Don't change the amount on a previously authorized debit with an unknown outcome.
      if ((authorization.amount ?? 1) !== expectedAmount) throw new PortraitError('unlockPending', 409);
      // Reuse the recorded authorization and Creem idempotency key after interruptions.
      const debit = await debitGeneration(authorization, reference);
      const saved = await db.from('pet_portrait_jobs').update({
        parameters: { ...job.parameters, generationCredits: authorization, creditDebitId: debit },
      }).eq('visitor', visitor.id).eq('id', job.id).eq('status', 'completed')
        .eq('parameters->generationCredits->>userId', userId).select('id');
      if (saved.error || !saved.data?.length) throw new PortraitError('unlockPending', 409);
    },
    async gallery() {
      const { data, error } = await bucket.list(visitor.id, { limit: 10 });
      if (error) throw new PortraitError('unavailable', 503);
      return data.flatMap(({ name }) => {
        const scene = name.match(/^([a-z][a-z0-9-]*)-preview\.jpg$/)?.[1];
        return isScene(scene) ? [scene] : [];
      });
    },
    async purchases(sessionId?: string | null, userId?: string) {
      if (sessionId) {
        if (checkoutId(sessionId)) {
          const session = await paymentSession(sessionId);
          const verified = verifyCheckout(visitor.id, session);
          if (verified.length) await recordPurchase(db, session, visitor.id, verified);
        }
      }
      const { data, error } = await db.rpc('paid_pet_portrait_scenes', { p_visitor: visitor.id });
      if (error) throw new PortraitError('paymentUnavailable', 503);
      const paid = (data ?? []).flatMap((row: { scene: unknown }) => isScene(row.scene) ? [row.scene] : []);
      if (userId) {
        const generated = await db.from('pet_portrait_jobs').select('scene,parameters')
          .eq('visitor', visitor.id).eq('status', 'completed').eq('parameters->generationCredits->>userId', userId);
        if (generated.error) throw new PortraitError('paymentUnavailable', 503);
        for (const job of generated.data ?? []) {
          if (isScene(job.scene) && /^cct_[A-Za-z0-9]+$/.test(job.parameters?.creditDebitId ?? '')) paid.push(job.scene);
        }
      }
      return [...new Set<Scene>(paid)];
    },
    async preview(scene: Scene) {
      const { data, error } = await bucket.download(path(scene, 'preview'));
      if (error) throw new PortraitError('missing', 404);
      return data;
    },
    async download(scene: Scene, inline = false) {
      const { data, error } = await bucket.createSignedUrl(path(scene, 'full'), 120,
        inline ? {} : { download: `pet-with-me-${scene}.jpg` });
      if (error) throw new PortraitError('missing', 404);
      return data.signedUrl;
    },
    async jobs() {
      const { data, error } = await db.from('pet_portrait_jobs')
        .select('id,scene,status,retry_count,error_code')
        .eq('visitor', visitor.id)
        .order('created_at', { ascending: false })
        .limit(30);
      if (error) throw new PortraitError('unavailable', 503);
      return data.map(row => ({
        id: row.id,
        scene: row.scene,
        status: row.status,
        retryCount: row.retry_count,
        errorCode: row.error_code ?? undefined,
        canRetry: safeRetry(row),
      })) as PortraitJob[];
    },
    async job(jobId: string) {
      const { data, error } = await db.from('pet_portrait_jobs')
        .select('id,scene,status,retry_count,error_code')
        .eq('visitor', visitor.id)
        .eq('id', jobId)
        .maybeSingle();
      if (error) throw new PortraitError('unavailable', 503);
      if (!data) throw new PortraitError('missing', 404);
      return {
        id: data.id,
        scene: data.scene,
        status: data.status,
        retryCount: data.retry_count,
        errorCode: data.error_code ?? undefined,
        canRetry: safeRetry(data),
      } as PortraitJob;
    },
    async createJob(scene: Scene, files: FormData, idempotencyKey: string,
      authorize?: (prompt: string, reference: string) => Promise<GenerationAuthorization>, guestPreview = false, galleryPreview = false) {
      if (!/^[A-Za-z0-9._:-]{8,128}$/.test(idempotencyKey)) throw new PortraitError('selection', 400);
      const requests = files.getAll('extraRequest');
      const extraRequest = requests[0] ?? '';
      if (requests.length > 1 || typeof extraRequest !== 'string' || extraRequest.trim().length > portraitRequestLimit) {
        throw new PortraitError('extraRequest', 400);
      }
      const images = await Promise.all(referenceRoles(scene).map(name => normalize(files.get(name))));
      const referenceKey = createHash('sha256').update(images.join('\n')).digest('hex');
      const retention = Number(process.env.PET_PORTRAIT_RETENTION_DAYS ?? 30);
      const expires = new Date(Date.now() + (Number.isSafeInteger(retention) && retention > 0 ? retention : 30) * 86400_000).toISOString();
      const id = randomUUID();
      const prompt = customizedPortraitPrompt(scene, extraRequest);
      const authorization = await authorize?.(prompt, `pet-portrait:${id}`);
      const { data, error } = await db.rpc('create_pet_portrait_job', {
        p_id: id, p_visitor: visitor.id, p_scene: scene, p_key: idempotencyKey, p_reference: referenceKey,
        p_prompt: prompt, p_version: scenes[scene].version, p_model: config.model,
        p_parameters: { n: 1, prompt_extend: false, watermark: false, generationCredits: authorization, guestPreview, galleryPreview }, p_expires: expires, p_daily_limit: dailyLimit,
      });
      if (error) throw new PortraitError('unavailable', 503);
      const job = data?.[0];
      if (!job) throw new PortraitError('limit', 429);
      if (job.id !== id) return this.job(job.id);
      // Wait for every upload to settle before cleanup; a late upload must not recreate a deleted draft.
      const uploads = await Promise.allSettled(referenceRoles(scene).map(async (name, index) => {
        const uploaded = await bucket.upload(`drafts/${visitor.id}/${id}-${name}.jpg`,
          Buffer.from(images[index].split(',', 2)[1], 'base64'),
          { contentType: 'image/jpeg', cacheControl: '0', upsert: false });
        if (uploaded.error) throw new PortraitError('storage', 502);
      }));
      if (uploads.some(result => result.status === 'rejected')) {
        const removed = await bucket.remove(referenceRoles(scene).map(name => `drafts/${visitor.id}/${id}-${name}.jpg`));
        if (!removed.error) {
          await db.from('pet_portrait_jobs').delete().eq('id', id).eq('visitor', visitor.id).eq('status', 'uploading');
          await db.from('pet_portrait_attempts').delete().eq('visitor', visitor.id).eq('scene', scene);
        }
        throw new PortraitError('storage', 502);
      }
      const ready = await db.from('pet_portrait_jobs').update({ status: 'queued' })
        .eq('id', id).eq('visitor', visitor.id).eq('status', 'uploading').select('id');
      if (ready.error || !ready.data?.length) {
        await bucket.remove(referenceRoles(scene).map(name => `drafts/${visitor.id}/${id}-${name}.jpg`));
        throw new PortraitError('storage', 502);
      }
      return this.job(id);
    },
    async processJob(jobId: string) {
      const claimed = await db.rpc('claim_pet_portrait_job', { p_id: jobId, p_visitor: visitor.id, p_daily_limit: dailyLimit });
      if (claimed.error) throw new PortraitError('unavailable', 503);
      const job = claimed.data?.[0];
      if (!job) return this.job(jobId);
      let sourceUrl = job.provider_image_url as string | undefined;
      let savedSource = Boolean(sourceUrl);
      const credit = job.parameters?.generationCredits as GenerationAuthorization | undefined;
      let debitId: string | undefined;
      let trial: Extract<CreditReservation, { settle: unknown }> | undefined;
      try {
        if (!isScene(job.scene)) throw new PortraitError('selection', 400);
        if (!sourceUrl) {
          const prompt = job.prompt || portraitPrompt(job.scene);
          if (!credit) {
            if (generationCreditsEnabled() && job.parameters?.guestPreview !== true && job.parameters?.galleryPreview !== true) throw new GenerationCreditsError('creditsRequired', 402);
            const moderation = await screenGenerationPrompt(prompt, `pet-portrait:${job.id}`).catch(() => {
              console.error('Portrait content moderation unavailable', { jobId });
              throw new PortraitError('moderationUnavailable', 503);
            });
            if (!moderation.allowed) throw new PortraitError('moderationBlocked', 422);
          }
          const downloads = await Promise.all(referenceRoles(job.scene).map(async name => {
            const downloaded = await bucket.download(`drafts/${visitor.id}/${job.id}-${name}.jpg`);
            if (downloaded.error) throw new PortraitError('references', 502);
            return `data:image/jpeg;base64,${Buffer.from(await downloaded.data.arrayBuffer()).toString('base64')}`;
          }));
          if (credit) {
            debitId = await debitGeneration(credit, `pet-portrait:${job.id}`);
            const debitSaved = await db.from('pet_portrait_jobs').update({
              parameters: { ...job.parameters, creditDebitId: debitId },
            }).eq('id', jobId).eq('visitor', visitor.id).eq('status', 'processing').select('id');
            if (debitSaved.error || !debitSaved.data?.length) throw new PortraitError('storage', 502);
          }
          if (!credit && job.parameters?.guestPreview === true) {
            const reservation = await drawingCredits().acquire(visitor.id, null);
            if (reservation.reason === 'login') throw new PortraitError('creditsLogin', 401);
            if (reservation.reason === 'busy') throw new PortraitError('trialBusy', 429);
            if (reservation.reason) throw new PortraitError('trialUnavailable', 503);
            trial = reservation;
          }
          const generated = await editPetPhoto({ images: downloads, prompt },
            { ...config, model: job.model || config.model });
          sourceUrl = generated.images[0];
          await trial?.settle(true).catch(() => console.error('Portrait trial settlement pending', { jobId }));
          const saved = await db.from('pet_portrait_jobs').update({
            provider_request_id: generated.requestId ?? null, provider_image_url: sourceUrl,
            usage: generated.usage ?? null, model: generated.model,
          }).eq('id', jobId).eq('visitor', visitor.id).eq('status', 'processing').select('id');
          if (saved.error || !saved.data?.length) throw new PortraitError('storage', 502);
          savedSource = true;
        }
        const source = await fetchImage(sourceUrl);
        const image = sharp(source, { limitInputPixels: 25_000_000 }).rotate();
        const small = await image.clone().resize({ width: 640, height: 640, fit: 'inside', withoutEnlargement: true }).jpeg().toBuffer();
        const { width, height } = await sharp(small).metadata();
        const watermark = portraitWatermark(width, height);
        const preview = await sharp(small).composite([{ input: watermark }]).jpeg({ quality: 85 }).toBuffer();
        const full = await image.resize({ width: 4096, height: 4096, fit: 'inside' }).jpeg({ quality: 90 }).toBuffer();
        const scenePath = path(job.scene as Scene, 'full');
        const previewPath = path(job.scene as Scene, 'preview');
        const options = { contentType: 'image/jpeg', cacheControl: '0', upsert: true };
        const uploadedFull = await bucket.upload(scenePath, full, options);
        if (uploadedFull.error) throw new Error('storage');
        const uploadedPreview = await bucket.upload(previewPath, preview, options);
        if (uploadedPreview.error) {
          await bucket.remove([scenePath]);
          throw new PortraitError('storage', 502);
        }
        const completed = await db.from('pet_portrait_jobs').update({
          status: 'completed', completed_at: new Date().toISOString(),
        }).eq('id', jobId).eq('visitor', visitor.id).eq('status', 'processing').select('id');
        if (completed.error || !completed.data?.length) {
          await bucket.remove([scenePath, previewPath]);
          throw new PortraitError('storage', 502);
        }
        await bucket.remove(referenceRoles(job.scene as Scene).map(name => `drafts/${visitor.id}/${job.id}-${name}.jpg`));
        return this.job(jobId);
      } catch (cause) {
        if (trial && cause instanceof BailianRejectedError) {
          await trial.settle(false).catch(() => console.error('Portrait trial refund pending', { jobId }));
        }
        let refundFailed = false;
        if (credit && debitId && !sourceUrl) {
          try { await reverseGeneration(credit.walletId, debitId); }
          catch {
            refundFailed = true;
            console.error(`Portrait credit reversal pending ${JSON.stringify({ jobId, walletId: credit.walletId, transactionId: debitId })}`);
          }
        }
        const errorCode = refundFailed ? 'creditReversalPending'
          : cause instanceof GenerationCreditsError ? cause.code
          : credit && debitId && !sourceUrl ? 'generationFailed'
          : cause instanceof BailianRejectedError ? 'provider_rejected'
          : savedSource ? 'delivery'
          : cause instanceof PortraitError && ['references', 'moderationBlocked', 'moderationUnavailable', 'creditsLogin', 'trialBusy', 'trialUnavailable'].includes(cause.code)
            ? cause.code : 'generation_unknown';
        await db.from('pet_portrait_jobs').update({
          status: 'failed',
          error_code: errorCode,
          completed_at: new Date().toISOString(),
        }).eq('id', jobId).eq('visitor', visitor.id).eq('status', 'processing');
        return this.job(jobId);
      }
    },
    async retryJob(jobId: string) {
      const job = await this.job(jobId);
      if (!job.canRetry) throw new PortraitError('retryUnavailable', 409);
      const retried = await db.rpc('retry_pet_portrait_job', { p_id: jobId, p_visitor: visitor.id });
      if (retried.error) throw new PortraitError('unavailable', 503);
      if (!retried.data?.length) throw new PortraitError('retryUnavailable', 409);
      return this.job(jobId);
    },
    async createRecoveryLink() {
      if (!(await this.purchases()).length) throw new PortraitError('paymentRequired', 403);
      const token = randomBytes(32).toString('base64url');
      await checked(db.from('pet_portrait_recovery_links').upsert({
        token_hash: createHash('sha256').update(token).digest('hex'), visitor: visitor.id,
        expires_at: new Date(Date.now() + 7 * 86400_000).toISOString(),
      }, { onConflict: 'visitor' }));
      return token;
    },
    async revokeRecoveryLink() {
      await checked(db.from('pet_portrait_recovery_links').delete().eq('visitor', visitor.id));
    },
    async deleteVisitor() {
      // Tombstone first: no new job claims or payment redelivery may restore this visitor's data.
      await checked(db.from('pet_portrait_deleted_visitors').upsert({ visitor: visitor.id }, { onConflict: 'visitor', ignoreDuplicates: true }));
      await checked(db.from('pet_portrait_delete_requests').insert({ visitor: visitor.id, reason: 'visitor_request', status: 'processing' }));
      // Remove job rows first so a running worker's completion compare-and-set fails and removes its output.
      await checked(db.from('pet_portrait_jobs').delete().eq('visitor', visitor.id));
      await this.revokeRecoveryLink();
      for (const prefix of [visitor.id, `drafts/${visitor.id}`]) {
        for (;;) {
          const files = await bucket.list(prefix, { limit: 100 });
          if (files.error) throw new PortraitError('storage', 502);
          if (!files.data.length) break;
          const removed = await bucket.remove(files.data.map(file => `${prefix}/${file.name}`));
          if (removed.error) throw new PortraitError('storage', 502);
        }
      }
      // Retain only pseudonymous usage counters for rate limits; remove the photo fingerprints.
      await checked(db.from('pet_portrait_attempts').update({ reference_key: '[deleted]' }).eq('visitor', visitor.id));
      await checked(db.from('pet_portrait_receipts').delete().eq('visitor', visitor.id));
      await checked(db.from('pet_portrait_order_items').delete().eq('visitor', visitor.id));
      await checked(db.from('pet_portrait_delete_requests').update({ status: 'completed', completed_at: new Date().toISOString() })
        .eq('visitor', visitor.id).eq('status', 'processing'));
    },
  };
}

function portraitDatabase(base: string, key: string) {
  return createClient(base, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: supabaseFetch },
  });
}

function safeRetry(row: { status: string; retry_count: number; error_code?: string }) {
  return row.status === 'failed' && row.retry_count < 3 && ['provider_rejected', 'delivery'].includes(row.error_code ?? '');
}
async function checked(query: PromiseLike<{ error: unknown }>) {
  const result = await query;
  if (result.error) throw new PortraitError('storage', 502);
}
async function recordPurchase(db: ReturnType<typeof portraitDatabase>, session: Checkout, visitor: string, ids: Scene[]) {
  const { error } = await db.rpc('settle_pet_portrait_payment', {
    p_checkout: session.id, p_visitor: visitor, p_scenes: ids,
    p_amount: session.amount_total, p_intent: session.payment_intent ?? null,
  });
  if (error) throw new PortraitError('paymentUnavailable', 503);
}

export async function creemWebhook(body: string, signature: string) {
  const secret = process.env.CREEM_WEBHOOK_SECRET;
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!secret || !base || !key) throw new PortraitError('paymentUnavailable', 503);
  const expected = createHmac('sha256', secret).update(body).digest();
  if (!/^[a-f0-9]{64}$/i.test(signature) || !timingSafeEqual(expected, Buffer.from(signature, 'hex'))) throw new PortraitError('signature', 400);
  const event = JSON.parse(body);
  if (event.eventType === 'refund.created' || event.eventType === 'dispute.created') {
    const refund = event.object;
    const transaction = typeof refund?.transaction === 'string' ? refund.transaction : refund?.transaction?.id;
    if (!/^(tran|tx)_[A-Za-z0-9]+$/.test(transaction ?? '')) throw new PortraitError('selection', 400);
    if (event.eventType === 'refund.created' && (refund.status !== 'succeeded' || !Number.isSafeInteger(refund.refund_amount) || refund.refund_amount <= 0)) return;
    const db = portraitDatabase(base, key);
    await checked(db.from('pet_portrait_refunds').upsert({ payment_intent: transaction,
      amount_refunded: refund.refund_amount || 1 }, { onConflict: 'payment_intent' }));
    await checked(db.rpc('refund_portrait_credits', { p_intent: transaction }));
    await checked(db.from('pet_portrait_order_items').update({ status: 'refunded', updated_at: new Date().toISOString() }).eq('payment_intent', transaction));
    return;
  }
  if (event.eventType !== 'checkout.completed') return;
  const session = normalizeCreemCheckout(event.object);
  if (await settleRoundSession(session)) return;
  const visitor = session.metadata?.visitor;
  if (!visitor || !/^[a-f0-9-]{36}$/.test(visitor)) throw new PortraitError('selection',400);
  const verified = verifyCheckout(visitor, session);
  if (!verified.length) throw new PortraitError('selection',400);
  await recordPurchase(portraitDatabase(base, key), session, visitor, verified);
}

async function normalize(file: FormDataEntryValue | null) {
  if (!(file instanceof File) || file.size < 1 || file.size > imageLimit ||
      !['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) throw new PortraitError('files', 400);
  try {
    const image = sharp(Buffer.from(await file.arrayBuffer()), { limitInputPixels: 24_000_000 });
    const { format } = await image.metadata();
    if (!format || !['jpeg', 'png', 'webp'].includes(format)) throw new Error();
    const jpg = await image.rotate().resize({ width: 1400, height: 1400, fit: 'inside', withoutEnlargement: true })
      .flatten({ background: '#ffffff' }).jpeg({ quality: 88 }).toBuffer();
    return `data:image/jpeg;base64,${jpg.toString('base64')}`;
  } catch { throw new PortraitError('files', 400); }
}

async function fetchImage(address: string) {
  const response = await fetch(address, { redirect: 'error', cache: 'no-store', signal: AbortSignal.timeout(25_000) });
  if (!response.ok || !response.body || Number(response.headers.get('content-length')) > maxProviderBytes) {
    throw new PortraitError('generation', 502);
  }
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > maxProviderBytes) {
      await reader.cancel();
      throw new PortraitError('generation', 502);
    }
    chunks.push(value);
  }
  return Buffer.concat(chunks);
}

type Checkout = {
  id: string;
  url: string | null;
  mode: string;
  status: string;
  payment_status: string;
  amount_total: number;
  currency: string;
  metadata?: Record<string, string>;
  payment_intent?: string | null;
};

export async function cleanupExpiredPortraits() {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!base || !key) throw new PortraitError('unavailable', 503);
  const db = portraitDatabase(base, key);
  const bucket = db.storage.from('pet-portraits');
  // A dead worker may have incurred a charge. Surface it for reconciliation; never regenerate automatically.
  await checked(db.from('pet_portrait_jobs').update({ status: 'failed', error_code: 'generation_unknown', completed_at: new Date().toISOString() })
    .eq('status', 'processing').lt('started_at', new Date(Date.now() - 10 * 60_000).toISOString()));
  const { data: jobs, error } = await db.from('pet_portrait_jobs')
    .select('id,visitor,scene').lt('expires_at', new Date().toISOString()).in('status', ['completed', 'failed', 'queued', 'uploading']).limit(100);
  if (error) throw new PortraitError('unavailable', 503);
  for (const job of jobs ?? []) {
    const removed = await bucket.remove([
      `${job.visitor}/${job.scene}-preview.jpg`, `${job.visitor}/${job.scene}-full.jpg`,
      `drafts/${job.visitor}/${job.id}-person.jpg`, `drafts/${job.visitor}/${job.id}-pet.jpg`,
    ]);
    if (removed.error) throw new PortraitError('storage', 502);
    await checked(db.from('pet_portrait_jobs').delete().eq('id', job.id));
  }
  return (jobs ?? []).length;
}

// A scheduler may invoke this to drain queued work missed by next/after. One job fits the route timeout.
export async function processQueuedPortrait() {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!base || !key) throw new PortraitError('unavailable', 503);
  const db = portraitDatabase(base, key);
  const { data, error } = await db.from('pet_portrait_jobs').select('id,visitor')
    .eq('status', 'queued').gt('expires_at', new Date().toISOString()).order('created_at', { ascending: true }).limit(1);
  if (error) throw new PortraitError('unavailable', 503);
  if (!data?.length) return false;
  await createPortraitStore(undefined, data[0].visitor).processJob(data[0].id);
  return true;
}

export async function restorePortraitGallery(token: unknown) {
  if (typeof token !== 'string' || !/^[A-Za-z0-9_-]{43}$/.test(token)) throw new PortraitError('recovery', 404);
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const secret = process.env.PET_PORTRAIT_COOKIE_SECRET || process.env.DRAWING_COOKIE_SECRET;
  if (!base || !key || !secret || secret.length < 32) throw new PortraitError('unavailable', 503);
  const { data, error } = await portraitDatabase(base, key).rpc('restore_pet_portrait_gallery', {
    p_hash: createHash('sha256').update(token).digest('hex'),
  });
  if (error) throw new PortraitError('unavailable', 503);
  const visitor = data?.[0]?.visitor;
  if (typeof visitor !== 'string' || !/^[a-f0-9-]{36}$/.test(visitor)) throw new PortraitError('recovery', 404);
  return `${visitor}.${createHmac('sha256', secret).update(visitor).digest('hex')}`;
}

export function checkoutEnabled() {
  return Boolean(process.env.CREEM_API_KEY && process.env.CREEM_WEBHOOK_SECRET && process.env.CREEM_PORTRAIT_PRODUCT_ID && process.env.NEXT_PUBLIC_SITE_URL);
}
export async function creemRequest(path: string, body?: Record<string, unknown>) {
  const key = process.env.CREEM_API_KEY;
  const mode = process.env.CREEM_MODE || 'test';
  if (!key || !['test','live'].includes(mode) || (mode === 'live' && key.startsWith('creem_test_'))) throw new PortraitError('paymentUnavailable',503);
  const base = mode === 'live' ? 'https://api.creem.io' : 'https://test-api.creem.io';
  const response = await fetch(base + '/v1/' + path, {
    method: body ? 'POST' : 'GET', headers: { 'x-api-key': key, 'Content-Type':'application/json' },
    ...(body ? { body: JSON.stringify(body) } : {}), cache:'no-store', signal:AbortSignal.timeout(15_000),
  });
  if (!response.ok) throw new PortraitError('paymentUnavailable',502);
  return await response.json();
}
type CreemCheckout = {
  id?:string; checkout_url?:string;status?:string;units?:number;metadata?:Record<string,string>;
  product?:string|{id?:string;billing_type?:string};
  order?: {status?:string;amount?:number;sub_total?:number;currency?:string;transaction?:string;amount_paid?:number;amount_due?:number;discount_amount?:number};
};
export function normalizeCreemCheckout(raw: CreemCheckout): Checkout {
  const product = typeof raw.product === 'string' ? raw.product : raw.product?.id;
  const expected = raw.metadata?.product === 'portrait-credits' ? process.env.CREEM_PREVIEW_PRODUCT_ID : process.env.CREEM_PORTRAIT_PRODUCT_ID;
  const order = raw.order;
  if (!raw.id || !checkoutId(raw.id) || !expected || product !== expected || raw.status !== 'completed' || raw.units !== 1 ||
    order?.status !== 'paid' || !Number.isSafeInteger(order.amount) || order.amount! <= 0 ||
    !Number.isSafeInteger(order.amount_paid) || !Number.isSafeInteger(order.amount_due) || order.amount_paid! < order.amount_due! || order.amount_due! <= 0 ||
    (order.discount_amount ?? 0) !== 0 || !/^(tran|tx)_[A-Za-z0-9]+$/.test(order.transaction ?? '')) throw new PortraitError('paymentUnavailable',400);
  return {id:raw.id,url:raw.checkout_url??null,mode:'payment',status:'complete',payment_status:'paid',currency:order.currency?.toLowerCase()??'',amount_total:order.amount!,metadata:raw.metadata,payment_intent:order.transaction};
}
export async function paymentSession(id:string) {
  if (!checkoutId(id)) throw new PortraitError('selection',400);
  return normalizeCreemCheckout(await creemRequest('checkouts?checkout_id='+encodeURIComponent(id)));
}
export function creemCheckoutUrl(raw: {checkout_url?:string}) {
  if (!raw.checkout_url) throw new PortraitError('paymentUnavailable',502);
  const url = new URL(raw.checkout_url);
  if(url.protocol !== 'https:' || !['creem.io','www.creem.io','checkout.creem.io','test-checkout.creem.io','test.creem.io'].includes(url.hostname)) throw new PortraitError('paymentUnavailable',502);
  return url.href;
}

export async function checkout(visitor: string, scenes: Scene[], locale: 'en' | 'zh', lang: string) {
  const site = process.env.NEXT_PUBLIC_SITE_URL;
  if (!site) throw new PortraitError('paymentUnavailable', 503);
  const returnUrl = new URL(`/${locale}/tools/pet-portrait`, site);
  if (lang === 'es' || lang === 'fr') returnUrl.searchParams.set('lang', lang);
  const url = returnUrl.href;
  const join = returnUrl.search ? '&' : '?';
  const amount = priceInCents(scenes.length);
  const product = process.env.CREEM_PORTRAIT_PRODUCT_ID;
  if (!product) throw new PortraitError('paymentUnavailable',503);
  const session = await creemRequest('checkouts', {
    product_id: product, units:1, custom_price:amount,
    request_id:`portrait-${visitor}-${[...scenes].sort().join('-')}-${Math.floor(Date.now()/1_800_000)}`,
    success_url: url + join + 'purchase=portraits#studio',
    metadata:{product:'pet-portrait',visitor,scenes:scenes.join(','),amount:String(amount)},
  });
  const checkoutUrl = creemCheckoutUrl(session);
  if (!checkoutId(session.id)) throw new PortraitError('paymentUnavailable',502);
  const db = portraitDatabase(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);
  const total = amount;
  const items = scenes.map((scene, index) => ({
    checkout_id: session.id,
    visitor,
    scene,
    status: 'pending',
    amount_cents: index === scenes.length - 1
      ? total - scenes.slice(0, index).reduce((sum, _, prior) => sum + (prior === 0 ? 1300 : prior === 1 ? 700 : 300), 0)
      : index === 0 ? 1300 : index === 1 ? 700 : 300,
  }));
  const { error } = await db.from('pet_portrait_order_items').upsert(items, { onConflict: 'checkout_id,scene', ignoreDuplicates: true });
  if (error) throw new PortraitError('paymentUnavailable', 503);
  return checkoutUrl;
}

function checkoutId(id: string | null): id is string {
  return !!id && /^(ch|chk)_[A-Za-z0-9]{1,240}$/.test(id);
}

function verifyCheckout(visitor: string, session: Checkout): Scene[] {
  const ids = session.metadata?.scenes?.split(',') ?? [];
  if (session.metadata?.product !== 'pet-portrait' || session.metadata.visitor !== visitor ||
    session.mode !== 'payment' || session.status !== 'complete' || session.payment_status !== 'paid' ||
    session.currency !== 'usd' || !ids.length || !ids.every(isScene) || new Set(ids).size !== ids.length ||
    !priceInCents(ids.length) || session.amount_total !== priceInCents(ids.length) || String(session.amount_total) !== session.metadata.amount) return [];
  return ids;
}

export async function settleRoundSession(session: {id:string; mode?:string; status?:string; payment_status?:string;currency?:string;amount_total?:number;metadata?:Record<string,string>;payment_intent?:string|null}) {
 if(session.metadata?.product!=='portrait-credits')return false;
 const owner=session.metadata.owner;
 if(!/^[uv]:[a-f0-9-]{36}$/.test(owner??'')||!/^(ch|chk)_[A-Za-z0-9]+$/.test(session.id)||session.mode!=='payment'||session.status!=='complete'||session.payment_status!=='paid'||session.currency!=='usd'||session.amount_total!==500||!/^(tran|tx)_[A-Za-z0-9]+$/.test(session.payment_intent??''))throw new PortraitError('paymentUnavailable',400);
 const {error}=await portraitDatabase(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!).rpc('settle_portrait_credits',{p_checkout:session.id,p_owner:owner,p_intent:session.payment_intent});
 if(error)throw new PortraitError('paymentUnavailable',503);
 return true;
}
