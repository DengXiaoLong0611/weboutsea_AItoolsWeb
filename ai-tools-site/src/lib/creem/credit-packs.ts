type Env = Record<string, string | undefined>;
type CreditPack = { credits: 5 | 10; cents: number; productId: string };

function packs(env: Env): CreditPack[] {
  const legacy = env.CREEM_GENERATION_PRODUCT_ID?.trim();
  const small = env.CREEM_GENERATION_PACK_5_ID?.trim();
  const large = env.CREEM_GENERATION_PACK_10_ID?.trim();
  if (!legacy || !small || !large || small === large ||
      ![legacy, small, large].every(id => /^prod_[A-Za-z0-9]+$/.test(id))) return [];
  return [{ credits: 5, cents: 500, productId: small }, { credits: 10, cents: 1000, productId: large }];
}

export function configuredCreditPacks(env: Env) {
  return packs(env).map(({ credits, cents }) => ({ credits, cents }));
}

export function resolveCreditPack(env: Env, credits: unknown) {
  return packs(env).find(pack => pack.credits === credits) ?? null;
}

export function packMatchesProduct(pack: CreditPack, product: {
  id?: string; price?: number; currency?: string; billing_type?: string;
} | null) {
  return product?.id === pack.productId && product.price === pack.cents &&
    product.currency?.toUpperCase() === 'USD' && product.billing_type === 'onetime';
}

export function portraitUnlockCost(env: Env) {
  return packs(env).length ? 5 : 1;
}

export function suggestedCreditPack(cost: number, balance: number) {
  const shortage = cost - balance;
  return shortage > 0 && shortage <= 5 ? 5 : shortage > 5 && shortage <= 10 ? 10 : null;
}
