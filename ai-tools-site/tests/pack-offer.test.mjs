import test from 'node:test';
import assert from 'node:assert/strict';
import { packOffer } from '../src/lib/creem/offer.ts';
const id = 'prod_DEMO';
const product = { id, mode: 'prod', name: 'Sample', currency: 'USD', price: 495, billing_type: 'onetime', status: 'active', metadata: 'private' };
test('offer exposes only public product name and fixed amount in minor units', () => {
  assert.deepEqual(packOffer(product, id, false), { name: 'Sample', currency: 'USD', cents: 495 });
  assert.ok(packOffer({...product, mode:'test'}, id, true));
});
test('no price for another product, inactive, mismatched environment or variable cost', () => {
  for (const change of [{id:'other'}, {mode:'test'}, {status:'archived'}, {price:0}, {price:2.3}, {currency:'JPY'}, {pay_what_you_want:true}, {billing_type:'recurring'}])
    assert.equal(packOffer({...product,...change}, id, false), null);
  assert.equal(packOffer(product, id, true), null);
  assert.equal(packOffer(null, id, false), null);
});
