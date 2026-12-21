import assert from 'node:assert/strict';
import test from 'node:test';
import { estimateParallelProgress, runConcurrentBatch } from '../src/lib/pet-portrait/batch-runner.ts';

test('runConcurrentBatch executes up to 3 jobs concurrently and preserves partial successes on failure', async () => {
  let active = 0;
  let peak = 0;
  const finished = [];
  const outcomes = await runConcurrentBatch(['studio', 'coast', 'home'], async scene => {
    active += 1;
    peak = Math.max(peak, active);
    await new Promise(resolve => setTimeout(resolve, scene === 'coast' ? 10 : 25));
    active -= 1;
    if (scene === 'home') throw new Error('generationFailed');
    finished.push(scene);
  }, 3);

  assert.equal(peak, 3);
  assert.deepEqual(finished.sort(), ['coast', 'studio']);
  assert.equal(outcomes[0].ok, true);
  assert.equal(outcomes[1].ok, true);
  assert.equal(outcomes[2].ok, false);
});

test('estimateParallelProgress stays capped below 100 until every job completes', () => {
  assert.equal(estimateParallelProgress(0, 0, 10), undefined);
  assert.equal(estimateParallelProgress(3, 0, 0), 0);
  const mid = estimateParallelProgress(3, 1, 16);
  assert.ok(mid > 33 && mid < 95);
  assert.equal(estimateParallelProgress(3, 2, 120), 95);
  assert.equal(estimateParallelProgress(3, 3, 28), 100);
});
