import 'server-only';

export async function screenGenerationPrompt(prompt: string, generationId: string) {
  const apiKey = process.env.CREEM_MODERATION_API_KEY?.trim();
  if (!apiKey?.startsWith('creem_')) throw new Error('Creem moderation key is not configured');

  const live = !apiKey.startsWith('creem_test_');
  const baseUrl = live ? 'https://api.creem.io' : 'https://test-api.creem.io';
  const response = await fetch(`${baseUrl}/v1/moderation/prompt`, {
    method: 'POST',
    redirect: 'error',
    cache: 'no-store',
    headers: { 'x-api-key': apiKey, 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt, external_id: generationId }),
    signal: AbortSignal.timeout(8_000),
  });
  if (!response.ok) throw new Error('Creem moderation request failed');

  const result = await response.json();
  if (typeof result?.id !== 'string' || !result.id || !['allow', 'flag', 'deny'].includes(result.decision)) {
    throw new Error('Invalid Creem moderation response');
  }

  const log = { generationId, moderationId: result.id, decision: result.decision, mode: live ? 'live' : 'test' };
  console.info(`Creem moderation decision ${JSON.stringify(log)}`);
  return { allowed: result.decision === 'allow', moderationId: result.id as string };
}
