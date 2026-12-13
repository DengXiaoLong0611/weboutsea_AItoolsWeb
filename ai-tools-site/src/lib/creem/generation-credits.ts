import 'server-only';
import { createClient, type User } from '@supabase/supabase-js';
import { supabaseServer } from '../supabase/server';
import { supabaseFetch } from '../supabase/transport';
import { screenGenerationPrompt } from './moderation';
import { configuredCreditPacks, packMatchesProduct, resolveCreditPack } from './credit-packs';

export class GenerationCreditsError extends Error {
  constructor(public code: string, public status: number) { super(code); }
}

type Customer = { id: string; external_id?: string };
type Wallet = { id: string; customer_id: string; name: string };
export type GenerationAuthorization = { walletId: string; moderationId: string; userId: string; amount?: 1 | 5 };

export function generationCreditsEnabled() {
  return Boolean(process.env.CREEM_GENERATION_PRODUCT_ID?.trim());
}

function config() {
  const key = process.env.CREEM_MODERATION_API_KEY?.trim();
  const product = process.env.CREEM_GENERATION_PRODUCT_ID?.trim();
  const test = key?.startsWith('creem_test_') ?? false;
  if (!key?.startsWith('creem_') || !/^prod_[A-Za-z0-9]+$/.test(product ?? '') ||
      (process.env.VERCEL_ENV === 'production' && test)) {
    throw new GenerationCreditsError('creditsUnavailable', 503);
  }
  return { key, product, mode: test ? 'test' : 'live', base: test ? 'https://test-api.creem.io' : 'https://api.creem.io' };
}

async function request<T>(path: string, body?: object): Promise<T | null> {
  const { key, base } = config();
  const response = await fetch(base + '/v1/' + path, {
    method: body ? 'POST' : 'GET', redirect: 'error', cache: 'no-store',
    headers: { 'x-api-key': key, 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(12_000),
  });
  if (response.status === 404 && !body) return null;
  const result = await response.json();
  if (!response.ok) {
    if (result?.code === 'insufficient_balance' || result?.error?.code === 'insufficient_balance') {
      throw new GenerationCreditsError('creditsRequired', 402);
    }
    throw new GenerationCreditsError('creditsUnavailable', 503);
  }
  return result as T;
}

export async function generationUser() {
  const auth = await supabaseServer();
  const result = await auth?.auth.getUser();
  if (result?.error && result.error.name !== 'AuthSessionMissingError') {
    throw new GenerationCreditsError('creditsUnavailable', 503);
  }
  const user = result?.data.user;
  if (!user?.email || !user.email_confirmed_at) throw new GenerationCreditsError('creditsLogin', 401);
  return user;
}

async function customerFor(user: User, create = false) {
  const { mode } = config();
  const binding = `creem_generation_customer_${mode}`;
  const stored = user.app_metadata[binding];
  if (typeof stored === 'string' && /^cust_[A-Za-z0-9]+$/.test(stored)) return stored;
  const lookup = 'customers?email=' + encodeURIComponent(user.email!);
  let customer = await request<Customer>(lookup);
  if (!customer && create) {
    try { customer = await request<Customer>('customers', { email: user.email, external_id: user.id }); }
    catch (error) {
      customer = await request<Customer>(lookup);
      if (!customer) throw error;
    }
  }
  if (!customer) return null;
  // Email alone cannot establish ownership of an existing Creem customer.
  if (customer.external_id !== user.id || !/^cust_[A-Za-z0-9]+$/.test(customer.id)) {
    throw new GenerationCreditsError('creditsUnavailable', 503);
  }
  if (create) {
    const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!base || !key) throw new GenerationCreditsError('creditsUnavailable', 503);
    const admin = createClient(base, key, {
      auth: { persistSession: false, autoRefreshToken: false }, global: { fetch: supabaseFetch },
    });
    const { error } = await admin.auth.admin.updateUserById(user.id, { app_metadata: { [binding]: customer.id } });
    if (error) throw new GenerationCreditsError('creditsUnavailable', 503);
  }
  return customer.id;
}

async function walletFor(user: User) {
  const id = await customerFor(user);
  if (!id) return null;
  const page = await request<{ data: Wallet[]; has_more?: boolean }>(`customer-credits/accounts?customer_id=${id}&limit=100`);
  const wallet = page?.data.find(item => item.name === 'generation' && item.customer_id === id);
  if (!wallet && page?.has_more) throw new GenerationCreditsError('creditsUnavailable', 503);
  return wallet?.id ?? null;
}

async function balanceOf(walletId: string) {
  const result = await request<{ balance: string }>(`customer-credits/accounts/${walletId}/balance`);
  if (!result || typeof result.balance !== 'string' || !/^\d+(\.\d+)?$/.test(result.balance)) {
    throw new GenerationCreditsError('creditsUnavailable', 503);
  }
  return result.balance;
}

export async function generationBalance(user: User) {
  const id = await walletFor(user);
  return id ? balanceOf(id) : '0';
}

type Payment = { id: string; customer: string; amount_paid: number; currency: string; status: string; created_at: number };
export async function generationPayments(user: User) {
  const customer = await customerFor(user);
  if (!customer) return [];
  const result = await request<{ items: Payment[] }>(`transactions/search?customer_id=${customer}&page_size=10`);
  return (result?.items ?? []).filter(item => item.customer === customer && Number.isFinite(item.created_at) &&
    Number.isSafeInteger(item.amount_paid) && /^[A-Z]{3}$/.test(item.currency)).slice(0, 10);
}

export async function generationCheckout(user: User, successUrl: string, requestedPack?: unknown) {
  let { product } = config();
  if (configuredCreditPacks(process.env).length) {
    const pack = resolveCreditPack(process.env, requestedPack);
    if (!pack) throw new GenerationCreditsError('invalidPack', 400);
    const current = await request<{ id?: string; price?: number; currency?: string; billing_type?: string }>(
      'products?product_id=' + encodeURIComponent(pack.productId));
    if (!packMatchesProduct(pack, current)) throw new GenerationCreditsError('packUnavailable', 503);
    product = pack.productId;
  } else if (requestedPack !== undefined) {
    throw new GenerationCreditsError('invalidPack', 400);
  }
  const customer = await customerFor(user, true);
  const result = await request<{ checkout_url: string }>('checkouts', {
    product_id: product, customer: { id: customer }, success_url: successUrl,
    metadata: { referenceId: user.id, product: 'generation-credits' },
  });
  const url = new URL(result?.checkout_url ?? '');
  if (url.protocol !== 'https:' || url.username || url.password ||
      !['creem.io', 'www.creem.io', 'checkout.creem.io', 'test-checkout.creem.io', 'test.creem.io'].includes(url.hostname)) {
    throw new GenerationCreditsError('creditsUnavailable', 503);
  }
  return url.href;
}

export async function authorizeGeneration(user: User, prompt: string, reference: string, amount: 1 | 5 = 1): Promise<GenerationAuthorization> {
  const walletId = await walletFor(user);
  if (!walletId || Number(await balanceOf(walletId)) < amount) throw new GenerationCreditsError('creditsRequired', 402);
  const moderation = await screenGenerationPrompt(prompt, `user:${user.id}:${reference}`).catch(() => {
    throw new GenerationCreditsError('moderationUnavailable', 503);
  });
  if (!moderation.allowed) throw new GenerationCreditsError('moderationBlocked', 422);
  return { walletId, moderationId: moderation.moderationId, userId: user.id, amount };
}

export async function debitGeneration(auth: GenerationAuthorization, reference: string) {
  const result = await request<{ id: string }>(`customer-credits/accounts/${auth.walletId}/debit`, {
    amount: String(auth.amount ?? 1), reference, idempotency_key: `debit:${reference}`, moderation_id: auth.moderationId,
  });
  if (!result || !/^cct_[A-Za-z0-9]+$/.test(result.id)) throw new GenerationCreditsError('creditsUnavailable', 503);
  return result.id;
}

export async function reverseGeneration(walletId: string, transactionId: string) {
  await request(`customer-credits/accounts/${walletId}/reverse`, { transaction_id: transactionId });
}
