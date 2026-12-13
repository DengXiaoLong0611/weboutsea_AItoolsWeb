import { isPlan } from '@/lib/creem/offer';
import { GenerationCreditsError, generationBalance, generationCheckout, generationCreditsEnabled, generationUser } from '@/lib/creem/generation-credits';
import { accountLanguage } from '@/lib/account-language';

const headers = { 'Cache-Control': 'private, no-store' };
const json = (data: unknown, status = 200) => Response.json(data, { status, headers });

function failure(error: unknown) {
  return error instanceof GenerationCreditsError ? json({ error: error.code }, error.status) : json({ error: 'creditsUnavailable' }, 503);
}

export async function GET() {
  if (!generationCreditsEnabled()) return json({ enabled: false });
  try {
    return json({ enabled: true, signedIn: true, balance: await generationBalance(await generationUser()) });
  } catch (error) {
    if (error instanceof GenerationCreditsError && error.status === 401) return json({ enabled: true, signedIn: false });
    return failure(error);
  }
}

export async function POST(request: Request) {
  if (!generationCreditsEnabled()) return json({ error: 'creditsUnavailable' }, 503);
  const origin = new URL(request.url).origin;
  if (request.headers.get('origin') !== origin) return json({ error: 'invalidOrigin' }, 403);
  try {
    const user = await generationUser();
    const body = await request.json();
    const language = accountLanguage(body?.locale);
    const locale = language === 'zh' ? 'zh' : 'en';
    const tool = body?.tool === 'hand-drawn-photo' ? 'hand-drawn-photo' : 'pet-portrait';
    const plan = tool === 'hand-drawn-photo' && body.plan === undefined ? 'single' : body.plan;
    if (!isPlan(plan) || (tool === 'hand-drawn-photo' && plan !== 'single')) return json({ error: 'invalidPlan' }, 400);
    const successUrl = new URL(`/${locale}/tools/${tool}`, origin);
    successUrl.searchParams.set('purchase', 'generation-credits');
    if (tool === 'pet-portrait' && body?.resumeAtResults === true) successUrl.hash = 'portrait-results';
    if (language === 'es' || language === 'fr') successUrl.searchParams.set('lang', language);
    return json({ url: await generationCheckout(user, successUrl.href, plan, tool) });
  } catch (error) { return failure(error); }
}
