import { connection } from 'next/server';
import { generationOffer } from '@/lib/creem/generation-credits';

export async function GET() {
  await connection();
  const offer = await generationOffer().catch(() => null);
  return Response.json({ offer }, {
    headers: { 'Cache-Control': 'public, max-age=0, s-maxage=60' },
  });
}
