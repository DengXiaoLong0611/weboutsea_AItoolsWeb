'use client';

import { useEffect, useRef, useState } from 'react';
import { accountLanguage, accountRoute, accountText } from '@/lib/account-language';
import { trackEvent } from '@/lib/analytics/events';
import { planKeys, portraitPlans, type Plan } from '@/lib/creem/offer';
import './portrait-price.css';

export function PortraitPrice({ language }: { language: string }) {
  const t = accountText(accountLanguage(language));
  return <div className="portrait-price">
    <strong>{t('Up to 3 free watermarked previews', '每个相册最多 3 张免费水印预览', 'Hasta 3 vistas gratuitas con marca de agua', 'Jusqu’à 3 aperçus gratuits avec filigrane')}</strong>
    <a href="#portrait-plans">{t('See portrait packages', '查看高清原片套餐', 'Ver paquetes', 'Voir les formules')} ↓</a>
  </div>;
}

type Props = {
  language: string;
  pending?: Plan;
  disabled?: boolean;
  onBuy?: (key: Plan) => void;
};

export function PortraitPlans({language, pending, disabled, onBuy}: Props) {
  const lang = accountLanguage(language);
  const t = accountText(lang);
  const [active,setActive] = useState<Plan[]>();
  const [attempt,setAttempt] = useState(0);
  const sectionRef = useRef<HTMLElement>(null);
  const pricingTracked = useRef(false);
  useEffect(() => {
    const element = sectionRef.current;
    if (!element || pricingTracked.current || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting) && !pricingTracked.current) {
        pricingTracked.current = true;
        trackEvent('view_pricing', { language: lang, surface: onBuy ? 'wallet' : 'public' });
        observer.disconnect();
      }
    }, { threshold: 0.25 });
    observer.observe(element);
    return () => observer.disconnect();
  }, [lang, onBuy]);
  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/credit-offer', {signal: AbortSignal.any([controller.signal, AbortSignal.timeout(15000)])})
      .then(response => response.ok ? response.json() : null)
      .then(data => { if (!controller.signal.aborted) setActive(Array.isArray(data?.plans) ? data.plans : []); })
      .catch(() => { if (!controller.signal.aborted) setActive([]); });
    return () => controller.abort();
  }, [attempt]);
  const studio = lang === 'zh' ? '/zh/tools/pet-portrait' : '/en/tools/pet-portrait';
  const query = lang === 'es' || lang === 'fr' ? '?lang=' + lang : '';
  const canBuy = !!onBuy;
  useEffect(() => {
    if (!active || !canBuy) return;
    const anchor = window.location.hash.slice(1);
    if (planKeys.some(key => anchor === 'package-' + key)) document.getElementById(anchor)?.scrollIntoView({block:'center'});
  }, [active, canBuy]);
  const titles = {
    single: t('Single Portrait','单张珍藏','Retrato individual','Portrait unique'),
    favorite: t('Favorite Collection','挚爱合影','Colección favorita','Collection préférée'),
    keepsake: t('Keepsake Collection','珍藏相册','Colección de recuerdos','Collection souvenir'),
  };
  return <section ref={sectionRef} className="portrait-packages" id="portrait-plans">
    <h2>{t('Keep the portraits you love','只为喜欢的合照付费','Elige tus retratos favoritos','Gardez vos portraits préférés')}</h2>
    <p>{t('One-time purchase · HD originals without watermarks · Free repeat downloads and digital frames',
      '一次性购买 · 高清无水印原片 · 免费重复下载和数字相框',
      'Pago único · Originales HD sin marca de agua · Descargas repetidas y marcos digitales gratis',
      'Achat unique · Originaux HD sans filigrane · Téléchargements ultérieurs et cadres numériques gratuits')}</p>
    {!active && <p role="status">{t('Checking packages…','正在核对套餐…','Consultando paquetes…','Vérification des offres…')}</p>}
    <div className="portrait-plan-grid">{planKeys.map(key => {
      const {photos, cents, redos} = portraitPlans[key];
      const price = '$' + (cents / 100).toFixed(2);
      const featured = key === 'favorite';
      const ready = active?.includes(key);
      const cta = featured ? t('Keep your 3 favorite portraits for $19.99','保留 3 张挚爱合影 · $19.99','Guarda tus 3 favoritas por $19.99','Gardez vos 3 préférés pour 19,99 $') :
        t(`Keep ${photos} ${photos===1?'portrait':'portraits'}`,`保留 ${photos} 张原片`,`Elegir ${photos}`,`Choisir ${photos}`);
      const anchor = 'package-' + key;
      const login = accountRoute('/auth/login',lang,studio + query + '#' + anchor);
      return <article id={anchor} className={featured ? 'plan-featured' : ''} key={key}>
        <header>{titles[key]} {featured && <small>{t('Recommended','推荐','Recomendado','Conseillé')}</small>}</header>
        <strong>{active === undefined || ready ? price : '—'}</strong>
        <span>{t(`${photos} HD ${photos===1?'portrait':'portraits'}`,`${photos} 张高清原片`,`${photos} retrato(s) HD`,`${photos} portrait(s) HD`)}</span>
        <span>{t(`${redos} free ${redos===1?'redo':'redos'} via support`,`含 ${redos} 次客服免费重做`,`${redos} retoques gratis por soporte`,`${redos} retouches offertes via le support`)}</span>
        {onBuy ? <button type="button" disabled={!ready || disabled || !!pending} aria-busy={pending===key} onClick={() => onBuy(key)}>
          {pending===key ? t('Opening checkout…','正在打开结账…','Abriendo el pago…','Ouverture du paiement…') :
            ready ? cta : t('Unavailable','暂不可用','No disponible','Indisponible')}
        </button> : ready ? <a href={login}>{cta}</a> :
          <span>{active ? t('Unavailable','暂不可用','No disponible','Indisponible') : '…'}</span>}
      </article>;
    })}</div>
    {active && active.length < planKeys.length && <button type="button" onClick={()=>{setActive(undefined);setAttempt(attempt+1);}}>
      {t('Refresh available packages','重新查询可用套餐','Actualizar ofertas','Actualiser les offres')}</button>}
    {!onBuy && <a href="#studio">{t('Preview for free before signing in','先免费预览，无需登录','Vista previa gratis sin iniciar sesión','Aperçu gratuit sans connexion')}</a>}
    <p>{t('USD. Taxes shown at checkout. Sign in to choose originals, up to three per gallery. Use another gallery for six. For a redo, contact support from Recent payments. Each paid illustration also uses one portrait from your package.',
      '美元计价，税费以结账页为准。登录后选片，每个相册最多 3 张，6 张可分批使用。免费重做请从「最近付款」联系支持。付费手绘也会占用一张名额。',
      'Precios en USD. Impuestos al pagar. Inicia sesión y elige hasta tres por galería. Usa dos galerías para seis. Solicita retoques en Pagos recientes. Cada ilustración de pago utiliza un retrato.',
      'Prix en USD. Taxes au paiement. Connectez-vous et choisissez trois portraits par galerie au maximum. Utilisez deux galeries pour six. Demandez une retouche via Paiements récents. Chaque illustration payante utilise un portrait.')}</p>
  </section>;
}
