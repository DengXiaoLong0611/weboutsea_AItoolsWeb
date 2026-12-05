import { NextRequest, NextResponse } from 'next/server';
import { portraitStore, visitorCookie, PortraitError, checkoutEnabled } from '@/lib/pet-portrait/server';
import { rootCookie, roundStatus, startRound, startCreditRound, roundCheckout, roundContext, galleryToken, confirmRoundCheckout } from '@/lib/pet-portrait/rounds';
import { GenerationCreditsError, generationBalance, generationCreditsEnabled, generationUser } from '@/lib/creem/generation-credits';
import { previewLimit } from '@/lib/pet-portrait/catalog';
const json=(body:unknown,status=200)=>NextResponse.json(body,{status,headers:{'Cache-Control':'private, no-store'}});
function current(request:NextRequest){const token=request.cookies.get(visitorCookie)?.value;const store=portraitStore(token);if(token!==store.visitor.token)throw new PortraitError('unavailable',409);return store.visitor.id;}
function failure(error:unknown){return error instanceof PortraitError||error instanceof GenerationCreditsError?json({error:error.code},error.status):json({error:'unavailable'},503);}
export async function GET(request:NextRequest){try{
 const creditMode=generationCreditsEnabled();
 return json({...await roundStatus(current(request),request.cookies.get(rootCookie)?.value,creditMode),checkout:!creditMode && checkoutEnabled() && !!process.env.CREEM_PREVIEW_PRODUCT_ID});
}catch(error){return failure(error);}}
export async function POST(request:NextRequest){try{
 const origin=request.headers.get('origin');if(!origin||(origin!==request.nextUrl.origin&&origin!==process.env.NEXT_PUBLIC_SITE_URL))throw new PortraitError('missing',403);
 if(Number(request.headers.get('content-length')??0)>4096)throw new PortraitError('selection',413);
 const text=await request.text();if(text.length>4096)throw new PortraitError('selection',413);
 const body=JSON.parse(text);const id=current(request),root=request.cookies.get(rootCookie)?.value;
 const creditMode=generationCreditsEnabled();
 if(body.action==='checkout'){
  if(creditMode)throw new PortraitError('paymentUnavailable',409);
  return json({url:await roundCheckout(id,root,body.locale==='zh'?'zh':'en')});
 }
 if(body.action==='confirm'){await confirmRoundCheckout(body.session,id,root);return json({confirmed:true});}
 let token:string,rootToken:string;
 if(body.action==='switch'){
  const ctx=await roundContext(id,root);
  if(typeof body.id!=='string'||!/^[a-f0-9-]{36}$/.test(body.id))throw new PortraitError('selection',400);
  if(body.id!==ctx.root){const {data,error}=await ctx.db.from('portrait_rounds').select('id').eq('id',body.id).eq('root',ctx.root).maybeSingle();if(error||!data)throw new PortraitError('missing',403);}
  token=galleryToken(body.id);rootToken=galleryToken(ctx.root);
 }else if(body.action==='start'){
  let next;
  if(creditMode){
   const user=await generationUser();
   const gallery=await portraitStore(request.cookies.get(visitorCookie)?.value).gallery();
   if(gallery.length<previewLimit)throw new PortraitError('selection',409);
   if(Number(await generationBalance(user))<1)throw new GenerationCreditsError('creditsRequired',402);
   next=await startCreditRound(id,user.id);
  }else next=await startRound(id,root);
  token=next.token;rootToken=next.root;
 }
 else throw new PortraitError('selection',400);
 const response=json({ready:true});const options={httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'lax' as const,path:'/',maxAge:60*60*24*365};
 response.cookies.set(visitorCookie,token,options);response.cookies.set(rootCookie,rootToken,options);return response;
}catch(error){return failure(error);}}
