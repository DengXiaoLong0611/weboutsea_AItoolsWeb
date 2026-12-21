export type BatchOutcome<T> =
  | { item: T; ok: true }
  | { item: T; ok: false; error: unknown };

export async function runConcurrentBatch<T>(
  items: readonly T[],
  worker: (item: T) => Promise<void>,
  concurrency = 3,
): Promise<BatchOutcome<T>[]> {
  if (!items.length) return [];
  const limit = Math.max(1, Math.min(concurrency, items.length));
  const outcomes = new Array<BatchOutcome<T>>(items.length);
  let cursor = 0;

  async function next() {
    while (cursor < items.length) {
      const index = cursor++;
      const item = items[index];
      try {
        await worker(item);
        outcomes[index] = { item, ok: true };
      } catch (error) {
        outcomes[index] = { item, ok: false, error };
      }
    }
  }

  await Promise.all(Array.from({ length: limit }, () => next()));
  return outcomes;
}

export function estimateParallelProgress(total: number, ready: number, elapsedSeconds: number): number | undefined {
  if (total <= 0) return undefined;
  if (ready >= total) return 100;
  const completedFraction = ready / total;
  const activeFraction = ((total - ready) / total) * Math.min(0.9, Math.max(0, elapsedSeconds) / 32);
  return Math.min(95, Math.floor((completedFraction + activeFraction) * 100));
}
