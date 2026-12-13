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
