'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
type Status={credits:number;signedIn:boolean;checkout:boolean;current:string;rounds:string[]};
const api='/api/pet-portrait/rounds';
export default function PortraitRounds({locale,ready,complete,busy,creditMode=false}:{locale:'en'|'zh';ready:boolean;complete:boolean;busy:boolean;creditMode?:boolean}){
 const zh=locale==='zh';const [status,setStatus]=useState<Status>();const [working,setWorking]=useState(false);const [error,setError]=useState('');
 async function load(){const response=await fetch(api,{cache:'no-store'});if(!response.ok)throw new Error('unavailable');setStatus(await response.json());}
 async function action(body:Record<string,unknown>){const response=await fetch(api,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});const data=await response.json();if(!response.ok)throw new Error(data.error);return data;}
 useEffect(()=>{if(!ready)return;let active=true;void(async()=>{try{
 const url=new URL(location.href),session=!creditMode&&url.searchParams.get('purchase')==='credits'?url.searchParams.get('checkout_id'):null;
 if(session){await action({action:'confirm',session});url.searchParams.delete('checkout_id');url.searchParams.delete('purchase');history.replaceState(null,'',url);}
 if(active)await load();
 }catch{if(active)setError(zh?'相册历史暂时无法读取，请稍后刷新。':'Gallery history is temporarily unavailable.');}})();return()=>{active=false;};},[ready,zh,creditMode]);
 async function run(body:Record<string,unknown>){if(working||busy)return;setWorking(true);setError('');try{const result=await action(body);if(result.url)location.assign(result.url);else location.reload();}catch(cause){
 const message=cause instanceof Error?cause.message:'';
 setError(message==='creditsRequired'?(zh?'生成点数不足，请从上方购买点数。':'Buy generation credits above to continue.')
 :message==='creditsLogin'?(zh?'请先登录账户。':'Sign in to continue.')
 :message==='paymentRequired'?(zh?'本轮额度已用完，请先购买新一轮额度。':'Please buy a new batch before generating again.')
 :(zh?'操作未完成，请稍后重试。':'Could not complete this action. Please try later.'));setWorking(false);}}
 if(!ready)return null;
 if(creditMode)return complete||Boolean(status&&status.rounds.length>1)||error ? <section className="portrait-round-panel" aria-label={zh?'肖像历史':'Portrait history'}>
 <h2>{zh?'肖像历史':'Portrait history'}</h2>
 {complete&&<button className="portrait-button" disabled={busy||working} onClick={()=>void run({action:'start'})}>{zh?'开始新的相册批次':'Start a new gallery batch'}</button>}
 {status&&status.rounds.length>1&&<label>{zh?'查看历史批次':'Previous batches'} <select disabled={working||busy} value={status.current} onChange={e=>void run({action:'switch',id:e.target.value})}>{status.rounds.map((id,index)=><option key={id} value={id}>{index+1}</option>)}</select></label>}
 {working&&<progress aria-label={zh?'正在处理':'Working'}/>}{error&&<p role="alert">{error}</p>}
 </section> : null;
 return <section className="portrait-round-panel" aria-label={zh?'生成额度与历史':'Credits and history'}>
 <h2>{zh?'继续创作':'Keep creating'}</h2><p>{zh?'首次免费预览用完后，可购买新一轮三张预览。购买预览额度不包含无水印下载；旧照片和订单会保留。':'After your free previews, buy a new batch of three. Preview credits do not include watermark-free downloads. Previous portraits and orders stay available.'}</p>
 {status&&<p>{zh?'可用轮次':'Available batches'}: <strong>{status.credits}</strong></p>}
 <div className="portrait-order-buttons">
 {complete&&status&&status.credits>0&&<button className="portrait-button" disabled={busy||working} onClick={()=>void run({action:'start'})}>{zh?'重新生成三张（使用 1 轮额度）':'Generate 3 new previews (1 batch)'}</button>}
 {complete&&(!status||status.credits===0)&&<p role="status">{zh?'本轮三张已生成。请购买新一轮，或登录使用账号额度。':'This batch is complete. Buy another batch, or log in to use your account credits.'}</p>}
 {status?.checkout&&<button className="portrait-button secondary" disabled={busy||working} onClick={()=>void run({action:'checkout',locale})}>{zh?'购买 1 轮／3 张预览 · US$5':'Buy 1 batch / 3 previews · US$5'}</button>}
 {status&&!status.checkout&&complete&&<span>{zh?'这个环境未配置预览轮次结账。':'Preview batch checkout is not configured in this environment.'}</span>}
 {!status?.signedIn&&<Link href={'/auth/login?next='+encodeURIComponent(`/${locale}/tools/pet-portrait/photos`)}>{zh?'登录使用账号额度':'Log in for account credits'} ↗</Link>}
 </div>
 {status&&status.rounds.length>1&&<label>{zh?'查看历史轮次':'Previous batches'} <select disabled={working||busy} value={status.current} onChange={e=>void run({action:'switch',id:e.target.value})}>{status.rounds.map((id,index)=><option key={id} value={id}>{zh?'第 '+(index+1)+' 轮':'Batch '+(index+1)}</option>)}</select></label>}
 {working&&<progress aria-label={zh?'正在处理':'Working'}/>}{error&&<p role="alert">{error}</p>}
 </section>;
}
