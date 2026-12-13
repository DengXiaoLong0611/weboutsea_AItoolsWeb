import { connection } from 'next/server';
import { verifiedProduct } from '@/lib/creem/generation-credits';
import { planKeys } from '@/lib/creem/offer';

export async function GET() {
  await connection();
  const available = await Promise.all(planKeys.map(async key =>
    await verifiedProduct(key).catch(() => null) ? key : null));
  return Response.json({ plans: available.filter(Boolean) }, {
    headers: { 'Cache-Control': 'public, max-age=0, s-maxage=60' },
  });
}
