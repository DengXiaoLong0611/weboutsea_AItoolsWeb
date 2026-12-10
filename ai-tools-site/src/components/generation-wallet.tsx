'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { accountLanguage, accountRoute, accountText } from '@/lib/account-language';
import './generation-wallet.css';

type Wallet = { enabled: boolean; signedIn?: boolean; balance?: string };

function useGenerationWallet(generating: boolean) {
  const [wallet, setWallet] = useState<Wallet>();
  const [error, setError] = useState(false);
  useEffect(() => {
    let controller: AbortController | undefined;
    function refresh() {
      controller?.abort();
      const current = new AbortController();
      controller = current;
      fetch('/api/generation-credits', { cache: 'no-store', signal: current.signal })
        .then(async response => {
          if (!response.ok) throw new Error('Wallet unavailable');
          const result = await response.json();
          if (!current.signal.aborted) {
            setWallet(result);
            setError(false);
          }
        }).catch(() => { if (!current.signal.aborted) setError(true); });
    }
    refresh();
    window.addEventListener('focus', refresh);
    return () => {
      controller?.abort();
      window.removeEventListener('focus', refresh);
    };
  }, [generating]);
  return { wallet, error };
}

export function WalletAccountLink({ locale, language = locale, generating = false, signedIn = false, showLogin = false }: {
  locale: string; language?: string; generating?: boolean; signedIn?: boolean; showLogin?: boolean;
}) {
  const { wallet } = useGenerationWallet(generating);
  const labels = language === 'zh' ? ['我的账户', '点', '登录'] : language === 'es' ? ['Mi cuenta', 'créditos', 'Iniciar sesión']
    : language === 'fr' ? ['Mon compte', 'crédits', 'Se connecter'] : ['My account', 'credits', 'Log in'];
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
  const lang = accountLanguage(language);
  const t = accountText(lang);
  const studio = `/${lang === 'zh' ? 'zh' : 'en'}/tools/pet-portrait`;
  const destination = lang === 'es' || lang === 'fr' ? `${studio}?lang=${lang}` : studio;

  if (!wallet?.enabled && !error) return null;
  return <div className="generation-wallet" aria-live="polite">
    {error && <p className="generation-wallet-error">{t('Credits are temporarily unavailable. Please try again.', '点数服务暂不可用，请稍后重试。', 'Los créditos no están disponibles temporalmente. Inténtalo de nuevo.', 'Les crédits sont temporairement indisponibles. Réessayez.')}</p>}
    {wallet?.enabled && (wallet.signedIn ? <>
      <div className="generation-wallet-summary"><strong>{t(`${wallet.balance} credits remaining`, `剩余 ${wallet.balance} 点`, `${wallet.balance} créditos restantes`, `${wallet.balance} crédits restants`)}</strong>
      <small>{t('1 credit per generation', '每次生成扣 1 点', '1 crédito por generación', '1 crédit par génération')}</small></div>
      <GenerationCreditCheckoutButton language={lang} disabled={generating} />
    </> : <a href={accountRoute('/auth/login', lang, destination)}>
      {t('Sign in to buy generation credits', '登录后购买生成点数', 'Inicia sesión para comprar créditos', 'Connectez-vous pour acheter des crédits')}
    </a>)}
  </div>;
}


export function GenerationCreditCheckoutButton({ language, disabled = false, resumeAtResults = false }: { language: string; disabled?: boolean; resumeAtResults?: boolean }) {
  const [pending, setPending] = useState(false);
  const [checkoutError, setCheckoutError] = useState(false);
  const lang = accountLanguage(language);
  const t = accountText(lang);

  async function buy() {
    setPending(true);
    setCheckoutError(false);
    try {
      const response = await fetch('/api/generation-credits', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ locale: lang, tool: 'pet-portrait', resumeAtResults }),
      });
      if (!response.ok) throw new Error('Checkout unavailable');
      const { url } = await response.json();
      window.location.assign(url);
    } catch {
      setPending(false);
      setCheckoutError(true);
    }
  }

  return <>
    <button type="button" className="portrait-button" disabled={pending || disabled} onClick={() => void buy()}>
        {pending ? t('Opening checkout…', '正在打开结账…', 'Abriendo el pago…', 'Ouverture du paiement…') : t('Buy generation credits', '购买生成点数', 'Comprar créditos', 'Acheter des crédits')}
      </button>
    {checkoutError && <p role="alert" className="generation-wallet-error">{
      t('Could not open checkout. Try again.', '无法打开结账，请重试。', 'No se pudo abrir el pago. Inténtalo de nuevo.', 'Impossible d’ouvrir le paiement. Réessayez.')
    }</p>}
  </>;
}
