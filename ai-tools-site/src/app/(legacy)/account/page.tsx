import { Suspense } from "react";
import { connection } from "next/server";
import { cookies } from "next/headers";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { signOut } from "@/app/auth/actions";
import { GenerationWallet } from "@/components/generation-wallet";
import { generationCreditsEnabled, generationPayments } from "@/lib/creem/generation-credits";
import { sceneName } from "@/lib/pet-portrait/catalog";
import { portraitStore, visitorCookie } from "@/lib/pet-portrait/server";
import { supabaseServer } from "@/lib/supabase/server";
import "@/components/auth-screen.css";
import { supportEmail } from "@/lib/support";

export const metadata = { title: "Account · Pet With Me" };

async function currentGallery(userId: string) {
  const token = (await cookies()).get(visitorCookie)?.value;
  if (!token) return [];
  const store = portraitStore(token);
  if (store.visitor.token !== token) return [];
  const [scenes, paid] = await Promise.all([store.gallery(), store.purchases(null, userId)]);
  return scenes.map(scene => ({ scene, purchased: paid.includes(scene) }));
}

async function AccountContent({ searchParams }: { searchParams: Promise<{ error?: string; lang?: string }> }) {
  await connection();
  const query = await searchParams;
  const locale = query.lang === 'en' ? 'en' : 'zh';
  const zh = locale === 'zh';
  const tr = (chinese: string, english: string) => zh ? chinese : english;
  const client = await supabaseServer();
  const result = await client?.auth.getUser();
  const user = result?.data.user;
  if (!user) redirect('/auth/login?next=' + encodeURIComponent(`/account?lang=${locale}`));
  const [payments, gallery] = await Promise.allSettled([
    generationCreditsEnabled() ? generationPayments(user) : Promise.resolve([]),
    currentGallery(user.id),
  ]);
  const formatDate = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeZone: 'UTC' });
  const studio = `/${locale}/tools/pet-portrait/photos`;
  return <main className="account-screen">
    <div className="account-dashboard">
      <Link className="account-back" href={`/${locale}`}>← Pet With Me</Link>
      <section className="account-card">
        <h1>{tr('我的账户', 'My account')}</h1>
        <p className="account-description">{tr('登录邮箱', 'Sign-in email')} · {user.email}</p>
        {user.created_at && <p className="account-description">{tr('注册日期', 'Member since')} · {formatDate.format(new Date(user.created_at))}</p>}
        <div className="account-links account-actions">
          <Link href="/auth/forgot-password">{tr('重置密码', 'Reset password')}</Link>
          <a href={`mailto:${supportEmail}`}>{tr('联系支持', 'Contact support')}</a>
          <form action={signOut}><button type="submit">{tr('退出登录', 'Sign out')}</button></form>
        </div>
        {query.error && <p role="alert">{tr('退出未成功，请重试。', 'Could not sign out. Please try again.')}</p>}
      </section>
      <section className="account-card">
        <h2>{tr('生成点数', 'Generation credits')}</h2>
        {generationCreditsEnabled()
          ? <GenerationWallet locale={locale} generating={false} />
          : <p>{tr('点数购买尚未开放。', 'Credit purchases are not available yet.')}</p>}
        <Link className="account-back" href={studio}>{tr('去生成肖像', 'Open portrait studio')} ↗</Link>
      </section>
      <section className="account-card">
        <h2>{tr('最近付款', 'Recent payments')}</h2>
        {payments.status === 'rejected' ? <p>{tr('暂时无法读取付款记录。', 'Payments are temporarily unavailable.')}</p>
          : payments.value.length === 0 ? <p>{tr('暂无已关联的付款记录。', 'No linked payments yet.')}</p>
          : <ul className="account-payments">{payments.value.map(payment => <li key={payment.id}>
            <span>{formatDate.format(new Date(payment.created_at))}</span>
            <span>{new Intl.NumberFormat(locale, { style: 'currency', currency: payment.currency }).format(payment.amount_paid / 100)}</span>
            <span>{payment.status === 'paid' ? tr('已付款', 'Paid') : payment.status === 'refunded' ? tr('已退款', 'Refunded') : payment.status}</span>
          </li>)}</ul>}
      </section>
      <section className="account-card">
        <h2>{tr('私人相册', 'Private gallery')}</h2>
        <p className="account-description">{tr('显示当前浏览器会话里的肖像和已购照片。', 'Portraits and purchases in this browser’s gallery.')}</p>
        {gallery.status === 'rejected' ? <p>{tr('暂时无法读取相册。', 'The gallery is temporarily unavailable.')}</p>
          : gallery.value.length === 0 ? <p>{tr('这个浏览器还没有肖像。', 'No portraits in this browser yet.')}</p>
          : <ul className="account-gallery">{gallery.value.map(({ scene, purchased }) => <li key={scene}>
            <Image unoptimized src={`/api/pet-portrait?action=preview&scene=${scene}`} alt={sceneName(scene, locale)} width={240} height={300} />
            <strong>{sceneName(scene, locale)}</strong>
            {purchased ? <a href={`/api/pet-portrait?action=download&scene=${scene}`}>{tr('下载已购照片', 'Download purchase')}</a> : <span>{tr('预览', 'Preview')}</span>}
          </li>)}</ul>}
        <Link className="account-back" href={studio}>{tr('打开肖像工作室', 'Open portrait studio')} ↗</Link>
      </section>
    </div>
  </main>;
}

export default function Account(props: Parameters<typeof AccountContent>[0]) {
  return <Suspense fallback={<main className="account-screen">正在载入账户服务…</main>}><AccountContent {...props} /></Suspense>;
}
