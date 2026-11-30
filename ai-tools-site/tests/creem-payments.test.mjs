import test from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { loadPortraitServer, rowsQuery } from './helpers/portrait-server.mjs';
const visitor='11111111-1111-4111-8111-111111111111';
const checkout={id:'ch_123',status:'completed',units:1,product:{id:'prod_portraits'},order:{status:'paid',amount:1300,currency:'USD',transaction:'tran_123',amount_paid:1560,amount_due:1560},metadata:{product:'pet-portrait',visitor,scenes:'studio',amount:'1300'}};
test('Creem verifies actual paid order, configured product, and currency before delivery',()=>{
 const server=loadPortraitServer({});
 const session=server.normalizeCreemCheckout(checkout);
 assert.equal(server.verifyCheckoutForTest(visitor,session).length,1);
 for(const raw of [{...checkout,status:'pending'},{...checkout,product:'prod_foreign'},{...checkout,units:2},{...checkout,order:{...checkout.order,status:'pending'}},{...checkout,order:{...checkout.order,amount_paid:0}}])assert.throws(()=>server.normalizeCreemCheckout(raw));
 assert.equal(server.verifyCheckoutForTest(visitor,server.normalizeCreemCheckout({...checkout,order:{...checkout.order,amount:1}})).length,0);
 assert.equal(server.verifyCheckoutForTest(visitor,server.normalizeCreemCheckout({...checkout,order:{...checkout.order,currency:'EUR'}})).length,0);
});
test('Creem rejects forged webhook signatures without querying private records',async()=>{
 const server=loadPortraitServer({});await assert.rejects(()=>server.creemWebhook('{}','0'.repeat(64)),{code:'signature'});
});
test('signed Creem portrait webhook settles by checkout identity and transaction',async()=>{
 const calls=[];const db={rpc:async(name,args)=>{calls.push({name,args});return {error:null};}};
 const server=loadPortraitServer(db);const body=JSON.stringify({eventType:'checkout.completed',object:checkout});
 await server.creemWebhook(body,createHmac('sha256','webhook-test-secret').update(body).digest('hex'));
 assert.equal(calls[0].name,'settle_pet_portrait_payment');assert.equal(calls[0].args.p_checkout,'ch_123');assert.equal(calls[0].args.p_intent,'tran_123');
});
test('signed Creem credit purchase validates amount and settles exactly one batch',async()=>{
 const calls=[];const db={rpc:async(name,args)=>{calls.push({name,args});return {error:null};}};
 const server=loadPortraitServer(db);
 const raw={...checkout,product:'prod_previews',order:{...checkout.order,amount:500},metadata:{product:'portrait-credits',owner:'v:'+visitor}};
 const body=JSON.stringify({eventType:'checkout.completed',object:raw});await server.creemWebhook(body,createHmac('sha256','webhook-test-secret').update(body).digest('hex'));
 assert.equal(calls[0].name,'settle_portrait_credits');assert.equal(calls[0].args.p_owner,'v:'+visitor);
 await assert.rejects(()=>server.settleRoundSession({...server.normalizeCreemCheckout(raw),amount_total:1}));
});
test('Creem refunds revoke download lines and unspent preview credits',async()=>{
 const updates=[],calls=[];const db={from:()=>rowsQuery([],value=>updates.push(value)),rpc:async(name)=>{calls.push(name);return {error:null};}};
 const server=loadPortraitServer(db);const body=JSON.stringify({eventType:'refund.created',object:{status:'succeeded',refund_amount:500,transaction:{id:'tran_123'}}});
 await server.creemWebhook(body,createHmac('sha256','webhook-test-secret').update(body).digest('hex'));
 assert.deepEqual(calls,['refund_portrait_credits']);assert.equal(updates[0].status,'refunded');
});
