import { test } from 'node:test';
import assert from 'node:assert/strict';
import { configuredCreditPacks, resolveCreditPack, packMatchesProduct, suggestedCreditPack, portraitUnlockCost } from '../src/lib/creem/credit-packs.ts';
const env = { CREEM_GENERATION_PRODUCT_ID: 'prod_legacy', CREEM_GENERATION_PACK_5_ID: 'prod_small', CREEM_GENERATION_PACK_10_ID: 'prod_large' };
test('launch requires two distinct, valid pack IDs; legacy pricing stays intact otherwise', () => {
  for (const partial of [{}, { ...env, CREEM_GENERATION_PACK_10_ID: 'prod_small' }, { ...env, CREEM_GENERATION_PACK_5_ID: 'invalid' }]) {
    assert.deepEqual(configuredCreditPacks(partial), []);
    assert.equal(portraitUnlockCost(partial), 1);
  }
  assert.equal(portraitUnlockCost(env), 5);
});
test('packs are server-selected and fixed at 5 or 10 USD, never an arbitrary client price', () => {
  assert.deepEqual(configuredCreditPacks(env), [{ credits: 5, cents: 500 }, { credits: 10, cents: 1000 }]);
  assert.equal(resolveCreditPack(env, 5)?.productId, 'prod_small');
  assert.equal(resolveCreditPack(env, 10)?.productId, 'prod_large');
  for (const bad of [undefined, 0, '5', 15, 'prod_small']) assert.equal(resolveCreditPack(env, bad), null);
});
test('reject wrong amount, currency, product or recurring billing before checkout', () => {
  const pack = resolveCreditPack(env, 5);
  const valid = { id: 'prod_small', price: 500, currency: 'USD', billing_type: 'onetime' };
  assert.ok(packMatchesProduct(pack, valid));
  for (const bad of [{price: 900}, {currency: 'EUR'}, {billing_type: 'recurring'}, {id: 'prod_large'}]) {
    assert.equal(packMatchesProduct(pack, { ...valid, ...bad }), false);
  }
});
test('choose the smallest pack that covers the shortage; never buy with enough balance', () => {
  assert.equal(suggestedCreditPack(5, 0), 5);
  assert.equal(suggestedCreditPack(10, 0), 10);
  assert.equal(suggestedCreditPack(10, 5), 5);
  assert.equal(suggestedCreditPack(10, 10), null);
  assert.equal(suggestedCreditPack(15, 0), null);
});
