import 'server-only';
import { createClient } from '@supabase/supabase-js';
import { createHmac, randomUUID } from 'node:crypto';
import { supabaseServer } from '../supabase/server';
import { supabaseFetch } from '../supabase/transport';
import { PortraitError, creemRequest, creemCheckoutUrl, paymentSession, settleRoundSession } from './server';

export const rootCookie = 'pet_portrait_root';
export const roundPrice = 500;
export function roundDatabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new PortraitError('unavailable',503);
  return createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false},global:{fetch:supabaseFetch}});
}
export function galleryToken(id:string) {
  const secret = process.env.PET_PORTRAIT_COOKIE_SECRET || process.env.DRAWING_COOKIE_SECRET || '';
  if(secret.length<32 || !/^[a-f0-9-]{36}$/.test(id)) throw new PortraitError('unavailable',503);
  return `${id}.${createHmac('sha256',secret).update(id).digest('hex')}`;
}
export async function roundContext(current:string,rootToken?:string) {
  void rootToken;
  const db=roundDatabase();
  const {data:round,error}=await db.from('portrait_rounds').select('root').eq('id',current).maybeSingle();
  if(error)throw new PortraitError('unavailable',503);
  const root=round?.root??current;
  const auth=await supabaseServer();
  const user=await auth?.auth.getUser();
  const userId=user?.data.user?.id;
  return {db,root,owner:userId?`u:${userId}`:`v:${root}`,signedIn:!!userId};
}
export async function roundStatus(current:string,rootToken?:string,creditMode=false) {
 const ctx=await roundContext(current,rootToken);
 const [{data,error},{data:rounds,error:roundError}]=await Promise.all([
 creditMode ? Promise.resolve({data:[],error:null}) : ctx.db.from('portrait_wallets').select('credits').in('owner',[ctx.owner,`v:${ctx.root}`]),
 ctx.db.from('portrait_rounds').select('id,created_at').eq('root',ctx.root).order('created_at',{ascending:true})]);
 if(error||roundError)throw new PortraitError('unavailable',503);
 return {credits:(data??[]).reduce((sum,row)=>sum+row.credits,0),signedIn:ctx.signedIn,current,rounds:[ctx.root,...(rounds??[]).map(r=>r.id)]};
}
export async function startCreditRound(current: string, userId: string) {
  const ctx = await roundContext(current);
  const owner = `u:${userId}`;
  if (ctx.owner !== owner) throw new PortraitError('missing', 403);
  const wallet = await ctx.db.from('portrait_wallets').upsert({ owner }, { onConflict: 'owner', ignoreDuplicates: true });
  if (wallet.error) throw new PortraitError('unavailable', 503);
  const next = await ctx.db.from('portrait_rounds').upsert(
    { id: randomUUID(), root: ctx.root, previous: current, owner },
    { onConflict: 'previous', ignoreDuplicates: true },
  );
  if (next.error) throw new PortraitError('unavailable', 503);
  const { data, error } = await ctx.db.from('portrait_rounds').select('id').eq('root', ctx.root).eq('previous', current).single();
  if (error || !data) throw new PortraitError('unavailable', 503);
  return { token: galleryToken(data.id), root: galleryToken(ctx.root) };
}
export async function startRound(current:string,rootToken?:string) {
 const ctx=await roundContext(current,rootToken);
 const {data,error}=await ctx.db.rpc('start_portrait_round',{p_root:ctx.root,p_previous:current,p_owner:ctx.owner,p_id:randomUUID()});
 if(error)throw new PortraitError('unavailable',503);
 if(!data)throw new PortraitError('paymentRequired',402);
 return {token:galleryToken(data),root:galleryToken(ctx.root)};
}
export async function roundCheckout(current:string,rootToken:string|undefined,locale:'en'|'zh') {
 const ctx=await roundContext(current,rootToken);
 const site=process.env.NEXT_PUBLIC_SITE_URL;
 if(!site)throw new PortraitError('paymentUnavailable',503);
 const back=new URL(`/${locale}/tools/pet-portrait/photos`,site).href;
 const product=process.env.CREEM_PREVIEW_PRODUCT_ID;
 if(!product)throw new PortraitError('paymentUnavailable',503);
 const session=await creemRequest('checkouts',{product_id:product,units:1,custom_price:roundPrice,request_id:randomUUID(),success_url:back+'?purchase=credits',metadata:{product:'portrait-credits',owner:ctx.owner}});
 return creemCheckoutUrl(session);
}
export async function confirmRoundCheckout(id:string,current:string,rootToken?:string) {
 if(!/^(ch|chk)_[A-Za-z0-9]+$/.test(id))throw new PortraitError('selection',400);
 const ctx=await roundContext(current,rootToken);
 const session=await paymentSession(id);
 if(![ctx.owner,`v:${ctx.root}`].includes(session.metadata?.owner??''))throw new PortraitError('missing',403);
 await settleRoundSession(session);
}
