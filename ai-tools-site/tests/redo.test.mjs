import test from 'node:test';
import assert from 'node:assert/strict';
import { redoReference } from '../src/lib/creem/redo.ts';
const products={single:'a',favorite:'b',keepsake:'c'};
const tx={id:'tx', customer:'c', order:'o',status:'paid',amount_paid:999,mode:'prod'};
const order={id:'o',customer:'c',transaction:'tx',status:'paid',mode:'prod',currency:'USD',amount:999,product:'a'};
test('per-order, stable, bounded redo slots',()=>{
  for (const [product, amount, limit] of [['a',999,1],['b',1999,2],['c',2999,3]]) {
    const ref=n=>redoReference({...tx,amount_paid:amount},{...order,product,amount},n,products,false);
    for(let i=1;i<=limit;i++)assert.equal(ref(i),'portrait-redo:o:'+i);
    for(const i of [0,1.5,limit+1])assert.throws(()=>ref(i));
  }
});
test('deny old offers, wrong owner, wrong transaction, refunds and invalid environments',()=>{
  for (const diff of [{amount:1499},{currency:'EUR'},{customer:'other'},{transaction:'other'},{mode:'test'},{product:'unknown'},{status:'pending'}])
    assert.throws(()=>redoReference(tx,{...order,...diff},1,products,false));
  for (const diff of [{status:'refunded'},{refunded_amount:1},{status:'chargedBack'},{order:'other'},{amount_paid:0}])
    assert.throws(()=>redoReference({...tx,...diff},order,1,products,false));
});
