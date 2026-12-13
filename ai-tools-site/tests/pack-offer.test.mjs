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
test('quote only counts an unambiguous AI generation wallet grant', () => {
  const grant = {type:'customerCredits', customer_credits:{amount:'10', requires_moderation:true}};
  const credits = features => packOffer({...product, features}, id, false).credits;
  assert.equal(credits([grant]), 10);
  assert.equal(credits([grant,grant]), undefined);
  assert.equal(credits([{...grant,customer_credits:{amount:'5'}}]), undefined);
  assert.equal(credits([{...grant,customer_credits:{amount:'0',requires_moderation:true}}]), undefined);
});

import { isPlan, planProducts, verifiedPlan } from '../src/lib/creem/offer.ts';
test('only known package keys are accepted, never product IDs or inherited properties', () => {
  for (const value of [null, undefined, {}, ['single'], 'constructor', '__proto__', 'prod_DEMO', '']) assert.equal(isPlan(value), false);
  assert.deepEqual(planProducts({CREEM_GENERATION_PRODUCT_ID:' a ',CREEM_FAVORITE_PRODUCT_ID:'b',CREEM_KEEPSAKE_PRODUCT_ID:'c'}),{single:'a',favorite:'b',keepsake:'c'});
});
for (const [key,price,amount] of [['single',999,'1'],['favorite',1999,'3'],['keepsake',2999,'6']]) {
  test(key + ' requires correct one-time USD price and AI wallet grant', () => {
    const grant={type:'customerCredits',customer_credits:{amount,requires_moderation:true}};
    const item={...product,price,features:[grant]};
    assert.equal(isPlan(key), true);
    assert.equal(verifiedPlan(key,item,id,false),true);
    for(const override of [{currency:'EUR'},{price:1499},{features:[]},{features:[grant,grant]},{features:[{...grant,customer_credits:{amount:'10',requires_moderation:true}}]},{usage_prices:[{}]},{mode:'test'}])
      assert.equal(verifiedPlan(key,{...item,...override},id,false),false);
  });
}
