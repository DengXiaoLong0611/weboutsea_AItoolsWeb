import assert from 'node:assert/strict';
import test from 'node:test';
import { createWalletStore } from '../src/lib/creem/wallet-store.ts';

test('wallet store deduplicates concurrent refresh calls across multiple subscribers', async () => {
  let fetchCount = 0;
  let resolveFetch;
  const store = createWalletStore(() => {
    fetchCount += 1;
    return new Promise(resolve => {
      resolveFetch = resolve;
    });
  });

  let notifications = 0;
  const unsubA = store.subscribe(() => { notifications += 1; });
  const unsubB = store.subscribe(() => { notifications += 1; });
  assert.equal(store.subscriberCount(), 2);

  const p1 = store.refresh();
  const p2 = store.refresh();
  assert.equal(fetchCount, 1);

  resolveFetch({ enabled: true, signedIn: true, balance: '3' });
  await Promise.all([p1, p2]);

  assert.deepEqual(store.getSnapshot(), {
    wallet: { enabled: true, signedIn: true, balance: '3' },
    error: false,
  });
  assert.equal(notifications, 2);

  unsubA();
  unsubB();
  assert.equal(store.subscriberCount(), 0);
});

test('wallet store surfaces error state without wiping previous wallet data', async () => {
  let shouldFail = false;
  const store = createWalletStore(async () => {
    if (shouldFail) throw new Error('network');
    return { enabled: true, signedIn: true, balance: '6' };
  });

  await store.refresh();
  assert.equal(store.getSnapshot().wallet?.balance, '6');

  shouldFail = true;
  await store.refresh();
  assert.equal(store.getSnapshot().error, true);
  assert.equal(store.getSnapshot().wallet?.balance, '6');
});
