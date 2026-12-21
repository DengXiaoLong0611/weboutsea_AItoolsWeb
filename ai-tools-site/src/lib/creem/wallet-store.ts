export type WalletSnapshot = {
  wallet?: { enabled: boolean; signedIn?: boolean; balance?: string };
  error: boolean;
};

type Fetcher = () => Promise<{ enabled: boolean; signedIn?: boolean; balance?: string }>;

export function createWalletStore(fetcher: Fetcher) {
  let state: WalletSnapshot = { error: false };
  let inflight: Promise<void> | null = null;
  const listeners = new Set<() => void>();

  function emit() {
    listeners.forEach(listener => listener());
  }

  function refresh(force = false): Promise<void> {
    if (inflight && !force) return inflight;
    const current = fetcher()
      .then(result => {
        state = { wallet: result, error: false };
        emit();
      })
      .catch(() => {
        state = { ...state, error: true };
        emit();
      })
      .finally(() => {
        if (inflight === current) inflight = null;
      });
    inflight = current;
    return current;
  }

  function subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }

  return {
    getSnapshot: () => state,
    refresh,
    subscribe,
    subscriberCount: () => listeners.size,
  };
}
