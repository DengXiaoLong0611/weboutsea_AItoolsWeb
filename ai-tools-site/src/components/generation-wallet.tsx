'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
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
  const account = `/account?lang=${locale === 'zh' ? 'zh' : 'en'}`;
  if (!signedIn && !wallet?.signedIn) return showLogin
    ? <Link href={`/auth/login?next=${encodeURIComponent(account)}`}>{labels[2]}</Link> : null;
  return <Link className="generation-account-link" href={account}>
    {labels[0]}{wallet?.signedIn && wallet.balance !== undefined && <span className="generation-credit-badge">{wallet.balance} {labels[1]}</span>}
  </Link>;
}

export function GenerationWallet({ locale, generating }: { locale: string; generating: boolean }) {
  const { wallet, error } = useGenerationWallet(generating);
  const [pending, setPending] = useState(false);
  const [checkoutError, setCheckoutError] = useState(false);
  const zh = locale === 'zh';

  async function buy() {
    setPending(true);
    setCheckoutError(false);
    try {
      const response = await fetch('/api/generation-credits', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ locale, tool: 'pet-portrait' }),
      });
      if (!response.ok) throw new Error('Checkout unavailable');
      const { url } = await response.json();
      window.location.assign(url);
    } catch {
      setPending(false);
      setCheckoutError(true);
    }
  }

  if (!wallet?.enabled && !error) return null;
  return <div className="generation-wallet" aria-live="polite">
    {(error || checkoutError) && <p className="generation-wallet-error">{zh ? '点数服务暂不可用，请稍后重试。' : 'Credits are temporarily unavailable. Please try again.'}</p>}
    {wallet?.enabled && (wallet.signedIn ? <>
      <div className="generation-wallet-summary"><strong>{zh ? `剩余 ${wallet.balance} 点` : `${wallet.balance} credits remaining`}</strong>
      <small>{zh ? '每次生成扣 1 点' : '1 credit per generation'}</small></div>
      <button type="button" className="portrait-button" disabled={pending || generating} onClick={() => void buy()}>
        {pending ? (zh ? '正在打开结账…' : 'Opening checkout…') : (zh ? '购买生成点数' : 'Buy generation credits')}
      </button>
    </> : <a href={`/auth/login?next=${encodeURIComponent(`/${zh ? 'zh' : 'en'}/tools/pet-portrait`)}`}>
      {zh ? '登录后购买生成点数' : 'Sign in to buy generation credits'}
    </a>)}
  </div>;
}
