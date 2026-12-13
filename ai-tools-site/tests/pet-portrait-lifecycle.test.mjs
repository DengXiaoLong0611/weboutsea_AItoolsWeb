import test from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import { portraitWatermark } from '../src/lib/pet-portrait/watermark.ts';
import { loadPortraitServer, rowsQuery, ProviderRejected } from './helpers/portrait-server.mjs';

const visitor = '11111111-1111-4111-8111-111111111111';
const session = { id: 'ch_12345678', mode: 'payment', status: 'complete', payment_status: 'paid', currency: 'usd', amount_total: 1300,
  metadata: { product: 'pet-portrait', visitor, scenes: 'studio', amount: '1300' } };

test('Creem normalized checkout verification rejects a self-consistent but underpriced checkout', () => {
  const server = loadPortraitServer({});
  assert.equal(server.verifyCheckoutForTest(visitor, session).length, 1);
  assert.equal(server.verifyCheckoutForTest(visitor, { ...session, amount_total: 1, metadata: { ...session.metadata, amount: '1' } }).length, 0);
});

test('refunded line items cannot keep download access through legacy receipts', async () => {
  const db = { storage: { from: () => ({}) }, rpc: async () => ({ data: [], error: null }), from(table) {
    return rowsQuery(table === 'pet_portrait_receipts' ? [{ scenes: ['studio'] }] : []);
  } };
  const store = loadPortraitServer(db).portraitStore('test-token');
  assert.equal((await store.purchases()).length, 0);
});

test('a completed credit-funded portrait can be downloaded repeatedly by its owner without another debit', async () => {
  const owner = '22222222-2222-4222-8222-222222222222';
  const filters = [];
  const signedPaths = [];
  const db = {
    storage: { from: () => ({ createSignedUrl: async path => {
      signedPaths.push(path);
      return { data: { signedUrl: 'https://storage.example/original' }, error: null };
    } }) },
    rpc: async () => ({ data: [], error: null }),
    from: () => {
      const query = rowsQuery([{ scene: 'studio', parameters: { creditDebitId: 'cct_paid' } }, { scene: 'home', parameters: {} }]);
      return Object.assign(query, { eq(key, value) { filters.push([key, value]); return this; } });
    },
  };
  const store = loadPortraitServer(db, { generationCredits: { debitGeneration: async () => assert.fail('download must not debit') } }).portraitStore('test-token');
  assert.deepEqual(Array.from(await store.purchases(null, owner)), ['studio']);
  assert.deepEqual(filters, [['visitor', visitor], ['status', 'completed'], ['parameters->generationCredits->>userId', owner]]);
  await store.download('studio');
  await store.download('studio');
  assert.deepEqual(signedPaths, [`${visitor}/studio-full.jpg`, `${visitor}/studio-full.jpg`]);
});

test('two workers claiming one queued job call the provider only once', async () => {
  const job = { id: 'job-1', visitor, scene: 'studio', status: 'queued', retry_count: 0, prompt: 'saved prompt', model: 'test-model' };
  let calls = 0;
  const db = {
    storage: { from: () => ({ download: async () => ({ data: new Blob(['reference']), error: null }) }) },
    from: () => rowsQuery([{ ...job }], value => Object.assign(job, value)),
    rpc: async name => {
      assert.equal(name, 'claim_pet_portrait_job');
      if (job.status !== 'queued') return { data: [], error: null };
      job.status = 'processing'; return { data: [{ ...job }], error: null };
    },
  };
  const store = loadPortraitServer(db, { generate: async () => { calls++; throw new ProviderRejected('rejected'); } }).portraitStore('test-token');
  await Promise.all([store.processJob('job-1'), store.processJob('job-1')]);
  assert.equal(calls, 1);
});

test('unknown provider outcomes are not retried as if no charge occurred', async () => {
  const row = { id: 'job-1', visitor, scene: 'studio', status: 'failed', retry_count: 0, error_code: 'generation_unknown' };
  const db = { storage: { from: () => ({}) }, from: () => rowsQuery([row]), rpc: async () => ({ data: [], error: null }) };
  await assert.rejects(loadPortraitServer(db).portraitStore('test-token').retryJob('job-1'));
});

test('paid portrait persists the debit before model generation and reverses it on failure', async () => {
  const credit = { walletId: 'cca_test', moderationId: 'mod_test' };
  const job = { id: 'job-1', visitor, scene: 'studio', status: 'processing', retry_count: 0, prompt: 'saved prompt', parameters: { generationCredits: credit } };
  const steps = [];
  const db = {
    storage: { from: () => ({ download: async () => ({ data: new Blob(['reference']), error: null }) }) },
    from: () => rowsQuery([{ ...job }], value => Object.assign(job, value)),
    rpc: async () => ({ data: [{ ...job }], error: null }),
  };
  const store = loadPortraitServer(db, {
    generate: async () => { steps.push('generate'); assert.equal(job.parameters.creditDebitId, 'cct_test'); throw new Error('provider failed'); },
    generationCredits: {
      debitGeneration: async authorization => { assert.equal(authorization, credit); steps.push('debit'); return 'cct_test'; },
      reverseGeneration: async (walletId, transactionId) => { steps.push('reverse'); assert.equal(walletId, 'cca_test'); assert.equal(transactionId, 'cct_test'); },
    },
  }).portraitStore('test-token');
  const result = await store.processJob(job.id);
  assert.equal(result.errorCode, 'generationFailed');
  assert.deepEqual(steps, ['debit', 'generate', 'reverse']);
});

test('storage deletion failures are reported instead of claiming the data was removed', async () => {
  const db = { storage: { from: () => ({ list: async () => ({ data: [{ name: 'studio-full.jpg' }], error: null }),
    remove: async () => ({ error: { message: 'storage down' } }) }) }, from: () => rowsQuery([]),
    rpc: async () => ({ data: true, error: null }) };
  await assert.rejects(loadPortraitServer(db).portraitStore('test-token').deleteVisitor());
});

test('invalid recovery tokens never query private orders', async () => {
  const db = { from() { throw new Error('Database must not be queried'); } };
  const server = loadPortraitServer(db);
  assert.equal(typeof server.restorePortraitGallery, 'function');
  await assert.rejects(server.restorePortraitGallery('guessable-order-id'));
});

test('delivery retries reuse the saved provider result without generating again', async () => {
  const row = { id: 'job-cached', visitor, scene: 'studio', status: 'queued', retry_count: 1,
    provider_image_url: 'https://provider.example/result.jpg' };
  let generated = 0;
  let fetched = 0;
  const db = { storage: { from: () => ({}) }, from: () => rowsQuery([row], value => Object.assign(row, value)),
    rpc: async () => ({ data: [{ ...row, status: 'processing' }], error: null }) };
  const store = loadPortraitServer(db, {
    generate: async () => { generated++; throw new Error('Must reuse saved image'); },
    fetch: async () => { fetched++; throw new Error('Temporary delivery outage'); },
  }).portraitStore('test-token');
  const result = await store.processJob(row.id);
  assert.equal(generated, 0);
  assert.equal(fetched, 1);
  assert.equal(result.errorCode, 'delivery');
  assert.equal(result.canRetry, true);
});

test('an anonymous wallet-mode portrait reserves a trial before generation and refunds a known rejection', async () => {
  const job = { id: 'guest-preview', visitor, scene: 'studio', status: 'processing', retry_count: 0,
    prompt: 'saved guest prompt', parameters: { guestPreview: true } };
  const steps = [];
  const db = {
    storage: { from: () => ({ download: async () => ({ data: new Blob(['reference']), error: null }) }) },
    from: () => rowsQuery([{ ...job }], value => Object.assign(job, value)),
    rpc: async () => ({ data: [{ ...job }], error: null }),
  };
  const store = loadPortraitServer(db, {
    generationCredits: { generationCreditsEnabled: () => true, debitGeneration: () => assert.fail('guest must not debit Creem') },
    moderate: async prompt => { assert.equal(prompt, job.prompt); steps.push('moderate'); return { allowed: true }; },
    drawingCredits: () => ({ acquire: async (id, user) => {
      assert.equal(id, visitor);
      assert.equal(user, null);
      steps.push('reserve');
      return { settle: async success => steps.push(success ? 'consume' : 'refund') };
    } }),
    generate: async () => { steps.push('generate'); throw new ProviderRejected('known rejection'); },
  }).portraitStore('test-token');
  assert.equal((await store.processJob(job.id)).errorCode, 'provider_rejected');
  assert.deepEqual(steps, ['moderate', 'reserve', 'generate', 'refund']);
});

test('an exhausted guest trial cannot call the image provider or debit the wallet', async () => {
  const job = { id: 'guest-preview', visitor, scene: 'studio', status: 'processing', retry_count: 0,
    parameters: { guestPreview: true } };
  const db = {
    storage: { from: () => ({ download: async () => ({ data: new Blob(['reference']), error: null }) }) },
    from: () => rowsQuery([{ ...job }], value => Object.assign(job, value)),
    rpc: async () => ({ data: [{ ...job }], error: null }),
  };
  const store = loadPortraitServer(db, {
    generationCredits: { generationCreditsEnabled: () => true, debitGeneration: () => assert.fail('guest must not debit Creem') },
    drawingCredits: () => ({ acquire: async () => ({ reason: 'login' }) }),
    generate: () => assert.fail('exhausted guest must not generate'),
  }).portraitStore('test-token');
  const result = await store.processJob(job.id);
  assert.equal(result.errorCode, 'creditsLogin');
  assert.equal(result.canRetry, false);
});


test('preview branding renders without container fonts', async () => {
  const svg = portraitWatermark(390, 500);
  assert.doesNotMatch(svg.toString(), /<text\b/);
  const stats = await sharp(svg).stats();
  assert.ok(stats.channels[3].max > 0);
  assert.ok(stats.channels[3].min === 0);
});

test('a saved watermarked preview unlocks once for its authenticated payer without calling the image provider', async () => {
  const userId = '22222222-2222-4222-8222-222222222222';
  const row = { id: 'existing-preview', prompt: 'saved prompt', parameters: { guestPreview: true } };
  const calls = [];
  const db = {
    from: () => rowsQuery([row], value => Object.assign(row, value)),
    storage: { from: () => ({ createSignedUrl: async () => ({ data: { signedUrl: 'https://storage.example/original' }, error: null }) }) },
  };
  const store = loadPortraitServer(db, { generationCredits: {
    debitGeneration: async (authorization, reference) => {
      calls.push(['debit', reference]);
      assert.equal(authorization.userId, userId);
      assert.equal(row.parameters.generationCredits.userId, userId);
      return 'cct_preview';
    },
  } }).portraitStore('test-token');
  const authorize = async (prompt, reference) => {
    assert.equal(prompt, row.prompt);
    calls.push(['authorize', reference]);
    return { walletId: 'cca_test', moderationId: 'mod_test', userId };
  };
  await store.unlockPreview('studio', userId, authorize);
  await store.unlockPreview('studio', userId, authorize);
  await assert.rejects(store.unlockPreview('studio', visitor, authorize), { status: 403 });
  assert.deepEqual(calls, [['authorize', 'portrait-unlock:existing-preview'], ['debit', 'portrait-unlock:existing-preview']]);
  assert.equal(row.parameters.creditDebitId, 'cct_preview');
});

test('five-credit unlock debits exactly once and leaves an older unsettled one-credit debit untouched', async () => {
  const userId = '22222222-2222-4222-8222-222222222222';
  const row = { id: 'wallet-preview', prompt: 'saved', parameters: { galleryPreview: true } };
  const debits = [];
  const db = {
    from: () => rowsQuery([row], value => Object.assign(row, value)),
    storage: { from: () => ({ createSignedUrl: async () => ({ data: { signedUrl: 'https://storage.example/original' }, error: null }) }) },
  };
  const store = loadPortraitServer(db, { generationCredits: {
    debitGeneration: async (auth, reference) => { debits.push([auth.amount, reference]); return 'cct_wallet'; },
  } }).portraitStore('test-token');
  const authorize = async () => ({ walletId: 'cca_test', moderationId: 'mod_test', userId, amount: 5 });
  await store.unlockPreview('studio', userId, authorize, 5);
  await store.unlockPreview('studio', userId, authorize, 5);
  assert.deepEqual(debits, [[5, 'portrait-unlock:wallet-preview']]);
  row.parameters = { galleryPreview: true, generationCredits: { walletId: 'cca_test', moderationId: 'moderation_old', userId } };
  await assert.rejects(store.unlockPreview('studio', userId, authorize, 5), { status: 409 });
  assert.equal(debits.length, 1);
});
