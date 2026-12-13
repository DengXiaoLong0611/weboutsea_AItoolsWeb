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
import { accountLanguage, accountRoute, accountText } from "@/lib/account-language";
import { SupportContacts } from "@/components/support-contacts";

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
  const locale = accountLanguage(query.lang);
  const zh = locale === 'zh';
  const t = accountText(locale);
  const siteLocale = zh ? 'zh' : 'en';
  const suffix = locale === 'es' || locale === 'fr' ? '?lang=' + locale : '';
  const account = accountRoute('/account', locale);
  const client = await supabaseServer();
  const result = await client?.auth.getUser();
  const user = result?.data.user;
  if (!user) redirect(accountRoute('/auth/login', locale, account));
  const [payments, gallery] = await Promise.allSettled([
    generationCreditsEnabled() ? generationPayments(user) : Promise.resolve([]),
    currentGallery(user.id),
  ]);
  const formatDate = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeZone: 'UTC' });
  const studio = `/${siteLocale}/tools/pet-portrait/photos${suffix}`;
  return <main className="account-screen" lang={locale}>
    <div className="account-dashboard">
      <Link className="account-back" href={`/${siteLocale}${suffix}`}>← Pet With Me</Link>
      <section className="account-card">
        <h1>{t('My account', '我的账户', 'Mi cuenta', 'Mon compte')}</h1>
        <p className="account-description">{t('Sign-in email', '登录邮箱', 'Correo de acceso', 'E-mail de connexion')} · {user.email}</p>
        {user.created_at && <p className="account-description">{t('Member since', '注册日期', 'Miembro desde', 'Membre depuis')} · {formatDate.format(new Date(user.created_at))}</p>}
        <div className="account-links account-actions">
          <Link href={accountRoute("/auth/forgot-password", locale, account)}>{t('Reset password', '重置密码', 'Restablecer contraseña', 'Réinitialiser le mot de passe')}</Link>
          <SupportContacts zh={zh} language={locale} />
          <form action={signOut}><input type="hidden" name="lang" value={locale} /><button type="submit">{t('Sign out', '退出登录', 'Cerrar sesión', 'Se déconnecter')}</button></form>
        </div>
        {query.error && <p role="alert">{t('Could not sign out. Please try again.', '退出未成功，请重试。', 'No se pudo cerrar la sesión. Inténtalo de nuevo.', 'Impossible de vous déconnecter. Réessayez.')}</p>}
      </section>
      <section className="account-card">
        <h2>{t('Portrait packages', '原片套餐', 'Paquetes de retratos', 'Formules de portraits')}</h2>
        {generationCreditsEnabled()
          ? <GenerationWallet locale={locale} generating={false} />
          : <p>{t('Portrait purchases are not available yet.', '套餐购买尚未开放。', 'La compra de paquetes aún no está disponible.', 'L’achat de formules n’est pas encore disponible.')}</p>}
        <Link className="account-back" href={studio}>{t('Open portrait studio', '去生成肖像', 'Abrir el estudio de retratos', 'Ouvrir le studio de portraits')} ↗</Link>
      </section>
      <section className="account-card">
        <h2>{t('Recent payments', '最近付款', 'Pagos recientes', 'Paiements récents')}</h2>
        {payments.status === 'rejected' ? <p>{t('Payments are temporarily unavailable.', '暂时无法读取付款记录。', 'Los pagos no están disponibles temporalmente.', 'Les paiements sont temporairement indisponibles.')}</p>
          : payments.value.length === 0 ? <p>{t('No linked payments yet.', '暂无已关联的付款记录。', 'Aún no hay pagos asociados.', 'Aucun paiement associé pour le moment.')}</p>
          : <ul className="account-payments">{payments.value.map(payment => <li key={payment.id}>
            <span>{formatDate.format(new Date(payment.created_at))}</span>
            <span>{new Intl.NumberFormat(locale, { style: 'currency', currency: payment.currency }).format(payment.amount_paid / 100)}</span>
            <span>{payment.status === 'paid' ? t('Paid', '已付款', 'Pagado', 'Payé') : payment.status === 'refunded' ? t('Refunded', '已退款', 'Reembolsado', 'Remboursé') : payment.status}</span>
            {payment.status === 'paid' && <a href={`mailto:support@pet-with-me.com?subject=${encodeURIComponent('Portrait redo · ' + payment.id)}&body=${encodeURIComponent(t('Please describe the portrait and the change you would like. Do not include payment card details.', '请描述需要重做的合照和希望调整的地方，请勿提供银行卡信息。','Describe el retrato y el cambio sin datos de tarjeta.', 'Décrivez le portrait et le changement sans coordonnées bancaires.'))}`}>{t('Request a redo','申请重做','Solicitar retoque','Demander une retouche')}</a>}
          </li>)}</ul>}
      </section>
      <section className="account-card">
        <h2>{t('Private gallery', '私人相册', 'Galería privada', 'Galerie privée')}</h2>
        <p className="account-description">{t('Portraits and purchases in this browser’s gallery.', '显示当前浏览器会话里的肖像和已购照片。', 'Retratos y compras de la galería de este navegador.', 'Portraits et achats de la galerie de ce navigateur.')}</p>
        {gallery.status === 'rejected' ? <p>{t('The gallery is temporarily unavailable.', '暂时无法读取相册。', 'La galería no está disponible temporalmente.', 'La galerie est temporairement indisponible.')}</p>
          : gallery.value.length === 0 ? <p>{t('No portraits in this browser yet.', '这个浏览器还没有肖像。', 'Aún no hay retratos en este navegador.', 'Aucun portrait dans ce navigateur pour le moment.')}</p>
          : <ul className="account-gallery">{gallery.value.map(({ scene, purchased }) => <li key={scene}>
            <Image unoptimized src={`/api/pet-portrait?action=preview&scene=${scene}`} alt={sceneName(scene, locale)} width={240} height={300} />
            <strong>{sceneName(scene, locale)}</strong>
            {purchased ? <a href={`/api/pet-portrait?action=download&scene=${scene}`}>{t('Download purchase', '下载已购照片', 'Descargar compra', 'Télécharger l’achat')}</a> : <span>{t('Preview', '预览', 'Vista previa', 'Aperçu')}</span>}
          </li>)}</ul>}
        <Link className="account-back" href={studio}>{t('Open portrait studio', '打开肖像工作室', 'Abrir el estudio de retratos', 'Ouvrir le studio de portraits')} ↗</Link>
      </section>
    </div>
  </main>;
}

export default function Account(props: Parameters<typeof AccountContent>[0]) {
  return <Suspense fallback={<main className="account-screen" aria-busy="true" />}><AccountContent {...props} /></Suspense>;
}
