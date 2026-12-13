export type CheckoutFailure = 'login' | 'security' | 'unavailable' | 'connection';

// This endpoint creates a checkout; it does not attempt a card charge.
export function checkoutFailure(status?: number, code?: unknown): CheckoutFailure {
  if (status === undefined) return 'connection';
  if (status === 401 && code === 'creditsLogin') return 'login';
  if (status === 403 && code === 'invalidOrigin') return 'security';
  return 'unavailable';
}

// A return URL can only trigger reads. The wallet remains authoritative.
export function walletRefreshDelays(search: string): number[] {
  return new URLSearchParams(search).get('purchase') === 'generation-credits'
    ? [3000, 10000] : [];
}
