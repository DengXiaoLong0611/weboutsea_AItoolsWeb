import { handleDrawingRequest, createDrawingGate } from '@/lib/pet-photo/server';
import { editPetPhoto, getBailianConfig } from '@/lib/pet-photo/bailian';
import { supabaseServer } from '@/lib/supabase/server';
import { configuredCreditPacks } from '@/lib/creem/credit-packs';
import { drawingCredits } from '@/lib/pet-photo/credit-store';
import { screenGenerationPrompt } from '@/lib/creem/moderation';
import { authorizeGeneration, debitGeneration, GenerationCreditsError, generationBalance, generationCreditsEnabled, generationUser, reverseGeneration, type GenerationAuthorization } from '@/lib/creem/generation-credits';

export const maxDuration = 240;
const gate = createDrawingGate();
const cookieName = 'drawing_visitor_v2';

function token(request: Request) {
  return request.headers.get('cookie')?.split(';').map(part => part.trim()).find(part => part.startsWith(`${cookieName}=`))?.slice(cookieName.length + 1);
}
function setVisitor(response: Response, value: string, request: Request) {
  response.headers.set('Set-Cookie', `${cookieName}=${value}; HttpOnly; SameSite=Lax; Path=/; Max-Age=31536000${new URL(request.url).protocol === 'https:' ? '; Secure' : ''}`);
  return response;
}
export async function GET(request: Request) {
  try {
    if (generationCreditsEnabled()) {
      const user = await generationUser().catch(error => {
        if (error instanceof GenerationCreditsError && error.status === 401) return null;
        throw error;
      });
      if (!user) {
        const credits = drawingCredits();
        const visitor = credits.visitor(token(request));
        const status = await credits.status(visitor.id, null);
        return setVisitor(Response.json({ ...status, wallet: true }, {
          headers: { 'Cache-Control': 'private, no-store' },
        }), visitor.token, request);
      }
      return Response.json({ wallet: true, signedIn: true, freeRemaining: 0,
        paidRemaining: Number(await generationBalance(user)), busy: false, packs: configuredCreditPacks(process.env) },
      { headers: { 'Cache-Control': 'private, no-store' } });
    }
    const credits = drawingCredits();
    const visitor = credits.visitor(token(request));
    const status = await credits.status(visitor.id, await getUser());
    return setVisitor(Response.json(status, { headers: { 'Cache-Control': 'private, no-store' } }), visitor.token, request);
  } catch { return Response.json({ error: '额度服务暂不可用，请稍后重试。' }, { status: 503, headers: { 'Cache-Control': 'no-store' } }); }
}

async function getUser() {
  const supabase = await supabaseServer();
  if (!supabase) return null;
  const { data: { user }, error } = await supabase.auth.getUser();
  // An invalid or missing session is a guest; network failures must fail closed.
  if (error && error.name !== 'AuthSessionMissingError') throw new Error('Authentication unavailable');
  return user?.id ?? null;
}

export async function POST(request: Request) {
  if (request.headers.get('origin') !== new URL(request.url).origin) return Response.json({ error: '请求来源无效。' }, { status: 403 });
  const walletEnabled = generationCreditsEnabled();
  if (walletEnabled) {
    const user = await generationUser().catch(error =>
      error instanceof GenerationCreditsError && error.status === 401 ? null : undefined);
    if (user === undefined) return Response.json({ error: '账户服务暂不可用，请稍后重试。' }, { status: 503 });
    if (user) return generateWithWallet(request, user);
  }
  return generateWithDrawingCredits(request, walletEnabled);
}

async function generateWithWallet(request: Request, user: Awaited<ReturnType<typeof generationUser>>) {
  const reference = `hand-drawn:${crypto.randomUUID()}`;
  let authorized: GenerationAuthorization | undefined;
  return handleDrawingRequest(request, {
    gate, paid: true,
    moderate: async prompt => { authorized = await authorizeGeneration(user, prompt, reference); return true; },
    quota: async () => {
      if (!authorized) return { reason: 'unavailable' };
      const { walletId } = authorized;
      try {
        const debit = await debitGeneration(authorized, reference);
        return { settle: async success => {
          if (success) return;
          try { await reverseGeneration(walletId, debit); }
          catch (error) {
            console.error(`Drawing credit reversal pending ${JSON.stringify({ reference, walletId, transactionId: debit })}`);
            throw error;
          }
        } };
      } catch (error) {
        return { reason: error instanceof GenerationCreditsError && error.status === 402 ? 'payment' : 'unavailable' };
      }
    },
    configured: () => { try { getBailianConfig(); return true; } catch { return false; } },
    generate: input => editPetPhoto(input),
    getUser: async () => user.id,
  });
}

async function generateWithDrawingCredits(request: Request, guestOnly: boolean) {
  let visitor;
  let credits;
  let user;
  try {
    credits = drawingCredits();
    visitor = credits.visitor(token(request));
    user = guestOnly ? null : await getUser();
  } catch { return Response.json({ error: '账户或额度服务暂不可用，请稍后重试。' }, { status: 503, headers: { 'Cache-Control': 'no-store' } }); }
  const response = await handleDrawingRequest(request, {
    gate,
    moderate: async prompt => (await screenGenerationPrompt(prompt, `hand-drawn:${crypto.randomUUID()}`)).allowed,
    quota: () => credits.acquire(visitor.id, user),
    configured: () => { try { getBailianConfig(); return true; } catch { return false; } },
    generate: input => editPetPhoto(input),
    getUser: async () => user,
  });
  return setVisitor(response, visitor.token, request);
}
