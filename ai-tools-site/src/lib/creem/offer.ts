// Only fixed-price, single-purchase products can be advertised as a pack.
export function packOffer(value: unknown, id: string, test: boolean) {
  const p = value as Record<string, unknown> | null;
  if (!p || p.id !== id || p.status !== 'active' || p.billing_type !== 'onetime' ||
      p.pay_what_you_want || (test ? !['test','sandbox'].includes(String(p.mode)) : p.mode !== 'prod') ||
      typeof p.price !== 'number' || !Number.isSafeInteger(p.price) || p.price <= 0 ||
      typeof p.currency !== 'string' || !['USD','EUR','GBP','CNY','CAD','AUD'].includes(p.currency) ||
      typeof p.name !== 'string' || !p.name.trim()) return null;
  return { name: p.name.trim().slice(0, 100), cents: p.price, currency: p.currency };
}
