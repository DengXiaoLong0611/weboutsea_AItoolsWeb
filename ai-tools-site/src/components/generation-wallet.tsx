'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { accountLanguage, accountRoute, accountText } from '@/lib/account-language';
import { checkoutFailure, walletRefreshDelays, type CheckoutFailure } from '@/lib/creem/checkout-feedback';
import { portraitPlans, type Plan } from '@/lib/creem/offer';
import { createWalletStore, type WalletSnapshot } from '@/lib/creem/wallet-store';
import { trackEvent } from '@/lib/analytics/events';
import { PortraitPlans } from './portrait-price';
import { PaymentMethods } from './payment-methods';
import './generation-wallet.css';

const serverSnapshot: WalletSnapshot = { error: false };
const walletStore = createWalletStore(async () => {
  const response = await fetch('/api/generation-credits', { cache: 'no-store' });
  if (!response.ok) throw new Error('Wallet unavailable');
  return response.json();
});

let focusRefCount = 0;
function handleWindowFocus() {
  void walletStore.refresh();
}

function useGenerationWallet(generating: boolean) {
  const snapshot = useSyncExternalStore(walletStore.subscribe, walletStore.getSnapshot, () => serverSnapshot);
  useEffect(() => {
    void walletStore.refresh(generating);
    const timers = walletRefreshDelays(window.location.search).map(delay =>
      window.setTimeout(() => { void walletStore.refresh(); }, delay)
    );
    if (focusRefCount++ === 0) window.addEventListener('focus', handleWindowFocus);
    return () => {
      timers.forEach(timer => window.clearTimeout(timer));
      if (--focusRefCount === 0) window.removeEventListener('focus', handleWindowFocus);
    };
  }, [generating]);
  return snapshot;
}

export function WalletAccountLink({ locale, language = locale, generating = false, signedIn = false, showLogin = false }: {
  locale: string; language?: string; generating?: boolean; signedIn?: boolean; showLogin?: boolean;
}) {
  const { wallet } = useGenerationWallet(generating);
  const labels = language === 'zh' ? ['我的账户', '张', '登录'] : language === 'es' ? ['Mi cuenta', 'retratos', 'Iniciar sesión']
    : language === 'fr' ? ['Mon compte', 'portraits', 'Se connecter'] : ['My account', 'portraits', 'Log in'];
  const lang = accountLanguage(language);
  const account = accountRoute('/account', lang);
  if (!signedIn && !wallet?.signedIn) return showLogin
    ? <Link href={accountRoute('/auth/login', lang, account)}>{labels[2]}</Link> : null;
  return <Link className="generation-account-link" href={account}>
    {labels[0]}{wallet?.signedIn && wallet.balance !== undefined && <span className="generation-credit-badge">{wallet.balance} {labels[1]}</span>}
  </Link>;
}

export function GenerationWallet({ locale, language = locale, generating }: { locale: string; language?: string; generating: boolean }) {
  const { wallet, error } = useGenerationWallet(generating);
  const [returned] = useState(() => typeof window !== 'undefined' && walletRefreshDelays(window.location.search).length > 0);
  const lang = accountLanguage(language);
  const t = accountText(lang);
  const studio = `/${lang === 'zh' ? 'zh' : 'en'}/tools/pet-portrait`;
  const destination = lang === 'es' || lang === 'fr' ? `${studio}?lang=${lang}` : studio;

  if (!wallet?.enabled && !error) return null;
  return <div className="generation-wallet" aria-live="polite">
    {returned && <p role="status">{t(
      'Check your balance before buying again. If charged without receiving your portraits, contact support.',
      '请先核对余额。若已扣款但套餐未到账，请联系支持，避免重复付款。',
      'Revisa el saldo antes de volver a pagar. Si te cobraron sin recibir tus retratos, contacta con soporte.',
      'Vérifiez votre solde avant de repayer. En cas de débit sans portraits, contactez le support.'
    )}</p>}
    {error && <p className="generation-wallet-error">{t('Packages are temporarily unavailable. Please try again.', '套餐服务暂不可用，请稍后重试。', 'Los paquetes no están disponibles temporalmente. Inténtalo de nuevo.', 'Les formules sont temporairement indisponibles. Réessayez.')}</p>}
    {wallet?.enabled && (wallet.signedIn ? <>
      <div className="generation-wallet-summary"><strong>{t(`Portraits remaining · ${wallet.balance}`, `剩余可选原片 ${wallet.balance} 张`, `Retratos restantes · ${wallet.balance}`, `Portraits restants · ${wallet.balance}`)}</strong></div>
      <GenerationCreditCheckoutButton language={lang} disabled={generating} resumeAtResults />
    </> : <a href={accountRoute('/auth/login', lang, destination)}>
      {t('Sign in to buy a portrait package', '登录后选择原片套餐', 'Inicia sesión para comprar un paquete', 'Connectez-vous pour acheter une formule')}
    </a>)}
  </div>;
}


export function GenerationCreditCheckoutButton({ language, disabled = false, resumeAtResults = false }: { language: string; disabled?: boolean; resumeAtResults?: boolean }) {
  const [pending, setPending] = useState<Plan>();
  const [checkoutError, setCheckoutError] = useState<CheckoutFailure>();
  const [loginRequired, setLoginRequired] = useState(false);
  const lang = accountLanguage(language);
  const t = accountText(lang);

  async function buy(plan: Plan) {
    if (pending || disabled) return;
    trackEvent('begin_checkout', {
      language: lang,
      plan,
      value: portraitPlans[plan].cents / 100,
      currency: 'USD',
      count: portraitPlans[plan].photos,
    });
    setPending(plan);
    setCheckoutError(undefined);
    setLoginRequired(false);
    let responseStatus: number | undefined;
    try {
      const response = await fetch('/api/generation-credits', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ plan, locale: lang, tool: 'pet-portrait', resumeAtResults }),
        signal: AbortSignal.timeout(20_000),
      });
      responseStatus = response.status;
      const result = await response.json().catch(() => null);
      if (!response.ok) {
        const failure = checkoutFailure(response.status, result?.error);
        setCheckoutError(failure);
        setLoginRequired(failure === 'login');
        setPending(undefined);
        return;
      }
      const { url } = result ?? {};
      if (typeof url !== 'string') throw new Error('Checkout unavailable');
      window.location.assign(url);
    } catch {
      setPending(undefined);
      setCheckoutError(checkoutFailure(responseStatus));
    }
  }

  const errors = {
    login: t('Your session has expired. Sign in again to continue to checkout.', '登录已过期，请重新登录后结账。', 'Tu sesión ha caducado. Inicia sesión de nuevo para pagar.', 'Votre session a expiré. Reconnectez-vous pour accéder au paiement.'),
    security: t('Checkout could not pass the security check. Reload this page and try again.', '结账未通过安全校验，请刷新当前页面后重试。', 'No se ha superado la comprobación de seguridad. Recarga esta página e inténtalo de nuevo.', 'Le contrôle de sécurité a échoué. Rechargez cette page et réessayez.'),
    unavailable: t('Checkout is temporarily unavailable. Please try again later. No card payment was attempted on this page.', '结账服务暂不可用，请稍后再试。当前页面尚未发起银行卡扣款。', 'El pago no está disponible temporalmente. Inténtalo más tarde. Esta página no ha intentado cobrar tu tarjeta.', 'Le paiement est temporairement indisponible. Réessayez plus tard. Aucun débit de carte n’a été tenté sur cette page.'),
    connection: t('The connection was interrupted or timed out before checkout opened. Check your connection and try again.', '打开结账前连接中断或超时，请检查网络后重试。', 'La conexión se ha interrumpido o ha caducado antes de abrir el pago. Comprueba tu conexión e inténtalo de nuevo.', 'La connexion a été interrompue ou a expiré avant l’ouverture du paiement. Vérifiez votre connexion et réessayez.'),
  };
  return <div className="generation-checkout">
    <PortraitPlans language={lang} pending={pending} disabled={disabled} onBuy={buy} />
    {checkoutError && <p role="alert" className="generation-wallet-error">{errors[checkoutError]} {loginRequired && <Link href={accountRoute('/auth/login', lang, accountRoute('/account', lang))}>{t('Sign in', '重新登录', 'Iniciar sesión', 'Se connecter')}</Link>}</p>}
    <PaymentMethods language={lang} />
  </div>;
}
