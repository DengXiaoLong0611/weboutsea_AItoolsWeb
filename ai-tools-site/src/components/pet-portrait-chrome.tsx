'use client';

import { useState, useSyncExternalStore } from 'react';
import { copy, type PortraitLanguage } from '@/lib/pet-portrait/copy';
import { trackEvent } from '@/lib/analytics/events';
import { WalletAccountLink } from './generation-wallet';

const languages = { en: 'English', zh: '简体中文', es: 'Español', fr: 'Français' };

function subscribeToNavigation(listener: () => void) {
  window.addEventListener('popstate', listener);
  return () => window.removeEventListener('popstate', listener);
}

function getExtraLanguage() {
  const lang = new URLSearchParams(window.location.search).get('lang');
  return lang === 'es' || lang === 'fr' ? lang : null;
}

function serverExtraLanguage() {
  return null;
}

export function usePortraitLanguage(locale: 'en' | 'zh'): PortraitLanguage {
  return useSyncExternalStore(subscribeToNavigation, getExtraLanguage, serverExtraLanguage) || locale;
}

export function PortraitNavTools({ locale, home }: { locale: 'en' | 'zh'; home: boolean }) {
  const language = usePortraitLanguage(locale);

  function changeLanguage(value: PortraitLanguage) {
    if (value === 'en' || value === 'zh') {
      if (value !== locale || window.location.search) {
        const url = new URL(window.location.href);
        url.pathname = home ? `/${value}` : `/${value}/tools/pet-portrait`;
        url.searchParams.delete('lang');
        window.location.assign(url);
      }
    } else {
      const url = new URL(window.location.href);
      url.searchParams.set('lang', value);
      window.history.replaceState(null, '', url);
      window.dispatchEvent(new PopStateEvent('popstate'));
    }
  }

  return (
    <div className="portrait-nav-tools">
      <WalletAccountLink locale={locale} language={language} showLogin={home} />
      <select aria-label="Language" value={language} onChange={event => changeLanguage(event.target.value as PortraitLanguage)}>
        {Object.entries(languages).map(([code, label]) => (
          <option key={code} value={code}>{label}</option>
        ))}
      </select>
    </div>
  );
}

export function PortraitShareButton({ locale, home }: { locale: 'en' | 'zh'; home: boolean }) {
  const language = usePortraitLanguage(locale);
  const t = copy[language];
  const [shareFeedback, setShareFeedback] = useState<{ manualUrl: string }>();

  async function copyShareLink() {
    const url = new URL(home ? `/${locale}` : `/${locale}/tools/pet-portrait`, window.location.origin);
    if (language === 'es' || language === 'fr') url.searchParams.set('lang', language);
    url.searchParams.set('utm_source', 'share');
    url.searchParams.set('utm_medium', 'referral');
    try {
      await navigator.clipboard.writeText(url.href);
      setShareFeedback({ manualUrl: '' });
    } catch {
      setShareFeedback({ manualUrl: url.href });
    }
    trackEvent('share', { locale, language, surface: home ? 'home' : 'studio' });
  }

  return (
    <>
      <button type="button" className="portrait-button secondary" onClick={() => void copyShareLink()}>
        {t.copyLink}
      </button>
      {shareFeedback && (
        <div role="status">
          <small>{shareFeedback.manualUrl ? t.copyManually : t.linkCopied}</small>
        </div>
      )}
      {shareFeedback?.manualUrl && (
        <input
          className="portrait-share-url"
          aria-label={t.copyLink}
          readOnly
          value={shareFeedback.manualUrl}
          onFocus={event => event.target.select()}
        />
      )}
    </>
  );
}
