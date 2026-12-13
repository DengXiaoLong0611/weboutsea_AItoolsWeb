'use client';

import { useEffect, useState } from 'react';
import { accountLanguage, accountText } from '@/lib/account-language';
import type { packOffer } from '@/lib/creem/offer';
import './portrait-price.css';

export function PackPrice({ language }: { language: string }) {
  const lang = accountLanguage(language);
  const t = accountText(lang);
  const [offer, setOffer] = useState<ReturnType<typeof packOffer>>();
  useEffect(() => {
    const abort = new AbortController();
    fetch('/api/credit-offer', { signal: AbortSignal.any([abort.signal, AbortSignal.timeout(6000)]) })
      .then(res => res.ok ? res.json() : null)
      .then(data => { if (!abort.signal.aborted) setOffer(data?.offer ?? null); })
      .catch(() => { if (!abort.signal.aborted) setOffer(null); });
    return () => abort.abort();
  }, []);
  const pack = t('Credit pack', '生成点数包', 'Paquete de créditos', 'Pack de crédits');
  const unit = t('credits', '点', 'créditos', 'crédits');
  return <div className="pack-price" role="status">
    {offer === undefined ? t('Checking price…','正在查询价格…','Consultando precio…','Vérification du prix…') :
      offer ? <><strong>{pack}{offer.credits ? ` · ${offer.credits} ${unit}` : ''} · {new Intl.NumberFormat(lang, {style:'currency', currency:offer.currency, currencyDisplay:'code'}).format(offer.cents / 100)}</strong>
        <span>{t('One-time purchase. Confirm the final total at checkout.', '一次性购买，最终含税金额以结账页为准。', 'Pago único. Confirma el total al pagar.', 'Achat unique. Vérifiez le total au paiement.')}</span></> :
        t('Check the pack size and total at checkout before paying.', '请在付款前核对结账页的点数和总价。', 'Comprueba los créditos y el total antes de pagar.', 'Vérifiez les crédits et le total avant de payer.')}
  </div>;
}

export function PortraitPrice({ language }: { language: string }) {
  const t = accountText(accountLanguage(language));
  const [open, setOpen] = useState(false);
  return <div className="portrait-price">
    <dl>
      <div><dt>{t('Preview','带水印预览','Vista previa','Aperçu')}</dt><dd>{t('Up to 3 free','最多 3 张免费','Hasta 3 gratis','Jusqu’à 3 gratuits')}</dd></div>
      <div><dt>{t('Original','无水印原片','Original','Original')}</dt><dd>{t('1 credit each','每张 1 点','1 crédito c/u','1 crédit par photo')}</dd></div>
    </dl>
    <details onToggle={event => setOpen(event.currentTarget.open)}>
      <summary>{t('Pricing & downloads','点数价格与下载规则','Precio y descargas','Prix et téléchargements')}</summary>
      <div>{t('Preview with a watermark per gallery. Sign in to unlock your favorites. Download unlocked originals again for free.',
        '免费预览额度按相册计算。登录后只解锁喜欢的照片，已解锁原片可免费重复下载。',
        'Vistas con marca de agua por galería. Inicia sesión para desbloquear tus favoritas. Volver a descargarlas es gratis.',
        'Aperçus avec filigrane par galerie. Connectez-vous pour débloquer vos favoris. Les téléchargements suivants sont gratuits.')}</div>
      {open && <PackPrice language={language} />}
    </details>
  </div>;
}
