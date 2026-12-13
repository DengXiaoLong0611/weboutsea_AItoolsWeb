// Only fixed-price, single-purchase products can be advertised as a pack.
export function packOffer(value: unknown, id: string, test: boolean) {
  const p = value as Record<string, unknown> | null;
  if (!p || p.id !== id || p.status !== 'active' || p.billing_type !== 'onetime' ||
      p.pay_what_you_want || (test ? !['test','sandbox'].includes(String(p.mode)) : p.mode !== 'prod') ||
      typeof p.price !== 'number' || !Number.isSafeInteger(p.price) || p.price <= 0 ||
      typeof p.currency !== 'string' || !['USD','EUR','GBP','CNY','CAD','AUD'].includes(p.currency) ||
      typeof p.name !== 'string' || !p.name.trim()) return null;
  const grants = Array.isArray(p.features) ? p.features.filter(f =>
    f?.type === 'customerCredits' && f.customer_credits?.requires_moderation === true
  ) : [];
  const amount = grants.length === 1 ? grants[0].customer_credits.amount : undefined;
  const credits = typeof amount === 'string' && /^[1-9]\d{0,7}$/.test(amount) ? Number(amount) : undefined;
  return { ...(credits ? { credits } : {}), name: p.name.trim().slice(0, 100), cents: p.price, currency: p.currency };
}

export const portraitPlans = {
  single: { photos: 1, cents: 999, redos: 1 },
  favorite: { photos: 3, cents: 1999, redos: 2 },
  keepsake: { photos: 6, cents: 2999, redos: 3 },
} as const;
export type Plan = keyof typeof portraitPlans;
export const planKeys = Object.keys(portraitPlans) as Plan[];

export function isPlan(value: unknown): value is Plan {
  return typeof value === 'string' && Object.hasOwn(portraitPlans, value);
}

export function planProducts(env: Record<string, string | undefined>) {
  return {
    single: env.CREEM_GENERATION_PRODUCT_ID?.trim(),
    favorite: env.CREEM_FAVORITE_PRODUCT_ID?.trim(),
    keepsake: env.CREEM_KEEPSAKE_PRODUCT_ID?.trim(),
  };
}

export function verifiedPlan(key: Plan, product: unknown, id: string, test: boolean) {
  const quote = packOffer(product, id, test);
  const expected = portraitPlans[key];
  return quote?.currency === 'USD' && quote.cents === expected.cents &&
    quote.credits === expected.photos && !((product as {usage_prices?: unknown[]}).usage_prices?.length);
}
