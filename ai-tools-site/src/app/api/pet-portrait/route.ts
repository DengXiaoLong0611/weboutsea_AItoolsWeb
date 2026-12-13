import { after, NextRequest, NextResponse } from 'next/server';
import { readLimitedBody, PortraitBodyError } from '@/lib/pet-portrait/http';
import { supabaseServer } from '@/lib/supabase/server';
import { isScene } from '@/lib/pet-portrait/catalog';
import { configuredCreditPacks, portraitUnlockCost } from '@/lib/creem/credit-packs';
import { authorizeGeneration, GenerationCreditsError, generationBalance, generationCreditsEnabled, generationUser } from '@/lib/creem/generation-credits';
import { checkout, checkoutEnabled, PortraitError, portraitStore, visitorCookie, restorePortraitGallery } from '@/lib/pet-portrait/server';

export const maxDuration = 240;
const headers = { 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' };
const json = (data: unknown, status = 200) => NextResponse.json(data, { status, headers });
function fail(error: unknown) {
  if (error instanceof PortraitBodyError) return json({ error: 'files' }, 413);
  if (error instanceof GenerationCreditsError) return json({ error: error.code }, error.status);
  return error instanceof PortraitError ? json({ error: error.code }, error.status) : json({ error: 'unavailable' }, 503);
}


async function portraitWalletUser() {
  if (!generationCreditsEnabled()) return null;
  try { return await generationUser(); }
  catch (error) {
    if (error instanceof GenerationCreditsError && error.code === 'creditsLogin') return null;
    throw error;
  }
}

async function portraitPurchases(store: ReturnType<typeof portraitStore>, checkout?: string | null) {
 const auth=await supabaseServer();const result=await auth?.auth.getUser();
 if(result?.data.user?.app_metadata?.portrait_admin===true)return store.gallery();
 return store.purchases(checkout,result?.data.user?.id);
}

export async function GET(request: NextRequest) {
  try {
    const token = request.cookies.get(visitorCookie)?.value;
    const store = portraitStore(token);
    const query = request.nextUrl.searchParams;
    const action = query.get('action');
    const scene = query.get('scene');
    if (action && token !== store.visitor.token) throw new PortraitError('missing', 404);
    if (action === 'jobs') return json({ jobs: await store.jobs() });
    if (action === 'job' && query.get('job')) return json({ job: await store.job(query.get('job')!) });
    if (action) {
      if (token !== store.visitor.token || !isScene(scene)) throw new PortraitError('missing', 404);
      if (action === 'preview') return new Response(await store.preview(scene), {
        headers: { ...headers, 'Content-Type': 'image/jpeg' },
      });
      if (action === 'download' || action === 'print') {
        const paid = await portraitPurchases(store);
        if (!paid.includes(scene)) throw new PortraitError('paymentRequired', 403);
        return NextResponse.redirect(await store.download(scene, action === 'print'), { headers });
      }
      throw new PortraitError('missing', 404);
    }
    const creditMode = generationCreditsEnabled();
    const [scenes, paid, user] = await Promise.all([
      store.gallery(),
      portraitPurchases(store, query.get('checkout')),
      portraitWalletUser(),
    ]);
    const mailbox = process.env.PET_PORTRAIT_PRINT_EMAIL?.trim();
    const printEmail = mailbox && /^[\w.+-]+@[\w.-]+\.[a-z]{2,}$/i.test(mailbox) ? mailbox : null;
    const previewRemaining = creditMode ? await store.previewRemaining() : undefined;
    const response = json({ scenes, paid, checkout: checkoutEnabled(), printEmail, creditMode, signedIn: Boolean(user), previewRemaining,
      unlockCost: portraitUnlockCost(process.env), packs: configuredCreditPacks(process.env) });
    if (token !== store.visitor.token) response.cookies.set(visitorCookie, store.visitor.token, {
      httpOnly: true, secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax', path: '/', maxAge: 60 * 60 * 24 * 365,
    });
    return response;
  } catch (error) { return fail(error); }
}

export async function POST(request: NextRequest) {
  try {
    const origin = request.headers.get('origin');
    if (!origin || origin !== request.nextUrl.origin && origin !== process.env.NEXT_PUBLIC_SITE_URL) throw new PortraitError('missing', 403);
    const bytes = await readLimitedBody(request, 3_700_000);
    const bodyRequest = new Request(request.url, { method: 'POST', headers: request.headers, body: Buffer.from(bytes) });
    if (request.nextUrl.searchParams.get('action') === 'restore') {
      const body = await bodyRequest.json().catch(() => null);
      const token = await restorePortraitGallery(body?.token);
      const response = json({ restored: true });
      response.cookies.set(visitorCookie, token, { httpOnly: true, secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax', path: '/', maxAge: 60 * 60 * 24 * 365 });
      return response;
    }
    const token = request.cookies.get(visitorCookie)?.value;
    const store = portraitStore(token);
    if (token !== store.visitor.token) throw new PortraitError('unavailable', 409);
    if (request.nextUrl.searchParams.get('action') === 'recovery') return json({ token: await store.createRecoveryLink() });
    if (request.nextUrl.searchParams.get('action') === 'revoke-recovery') {
      await store.revokeRecoveryLink(); return json({ revoked: true });
    }
    if (request.nextUrl.searchParams.get('action') === 'unlock') {
      if (!generationCreditsEnabled()) throw new PortraitError('selection', 400);
      const user = await generationUser();
      const body = await bodyRequest.json().catch(() => null);
      if (!isScene(body?.scene)) throw new PortraitError('selection', 400);
      const cost = portraitUnlockCost(process.env);
      await store.unlockPreview(body.scene, user.id, (prompt, reference) => authorizeGeneration(user, prompt, reference, cost), cost);
      return json({ scene: body.scene });
    }
    if (request.nextUrl.searchParams.get('action') === 'unlock-selected') {
      const cost = portraitUnlockCost(process.env);
      if (cost !== 5) throw new PortraitError('selection', 400);
      const user = await generationUser();
      const body = await bodyRequest.json().catch(() => null);
      const requested: unknown = body?.scenes;
      if (!Array.isArray(requested) || requested.length < 1 || requested.length > 2 ||
          !requested.every(isScene) || new Set(requested).size !== requested.length) throw new PortraitError('selection', 400);
      const [available, alreadyPaid] = await Promise.all([store.gallery(), portraitPurchases(store)]);
      if (requested.some(scene => !available.includes(scene))) throw new PortraitError('selection', 400);
      const remaining = requested.filter(scene => !alreadyPaid.includes(scene));
      const balance = Number(await generationBalance(user));
      if (balance < remaining.length * cost) {
        return json({ error: 'creditsRequired', balance }, 402);
      }
      // Each original retains its own task reference and idempotent debit.
      // If processing is interrupted, a new request skips already purchased originals.
      for (const scene of remaining) {
        await store.unlockPreview(scene, user.id, (prompt, reference) => authorizeGeneration(user, prompt, reference, cost), cost);
      }
      return json({ paid: requested });
    }
    if (request.nextUrl.searchParams.get('action') === 'checkout') {
      if (portraitUnlockCost(process.env) === 5) throw new PortraitError('selection', 400);
      if (generationCreditsEnabled()) await generationUser();
      const body = await bodyRequest.json().catch(() => null);
      const scenes: unknown = body?.scenes;
      if (!Array.isArray(scenes) || scenes.length < 1 || scenes.length > 3 || !scenes.every(isScene) ||
          new Set(scenes).size !== scenes.length) throw new PortraitError('selection', 400);
      const [available, owned] = await Promise.all([store.gallery(), portraitPurchases(store)]);
      if (scenes.some(scene => !available.includes(scene) || owned.includes(scene))) throw new PortraitError('selection', 400);
      return json({ url: await checkout(store.visitor.id, scenes, body.locale === 'zh' ? 'zh' : 'en', body.lang) });
    }
    if (request.nextUrl.searchParams.get('action') === 'retry') {
      const body = await bodyRequest.json().catch(() => null);
      if (typeof body?.jobId !== 'string') throw new PortraitError('selection', 400);
      const job = await store.retryJob(body.jobId);
      after(() => store.processJob(job.id));
      return json({ job });
    }
    const form = await bodyRequest.formData().catch(() => null);
    const scene = form?.get('scene');
    if (!form || !isScene(scene)) throw new PortraitError('files', 400);
    if (request.nextUrl.searchParams.get('action') === 'job') {
      const idempotencyKey = request.headers.get('idempotency-key');
      if (!idempotencyKey) throw new PortraitError('selection', 400);
      const job = await store.createJob(scene, form, idempotencyKey, undefined, false, generationCreditsEnabled());
      if (job.status === 'queued') after(() => store.processJob(job.id));
      return json({ job });
    }
    throw new PortraitError('selection', 400);
  } catch (error) { return fail(error); }
}

export async function DELETE(request: NextRequest) {
  try {
    const origin = request.headers.get('origin');
    if (!origin || origin !== request.nextUrl.origin && origin !== process.env.NEXT_PUBLIC_SITE_URL) throw new PortraitError('missing', 403);
    const token = request.cookies.get(visitorCookie)?.value;
    const store = portraitStore(token);
    if (token !== store.visitor.token) throw new PortraitError('unavailable', 409);
    await store.deleteVisitor();
    const response = json({ deleted: true });
    response.cookies.set(visitorCookie, store.visitor.token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 0,
    });
    return response;
  } catch (error) { return fail(error); }
}
