import { accountLanguage, accountText } from '@/lib/account-language';

export function PaymentMethods({ language }: { language: string }) {
  const t = accountText(accountLanguage(language));
  return <section className="payment-methods" aria-label={t('Payment methods', '付款方式', 'Métodos de pago', 'Moyens de paiement')}>
    <p className="payment-methods-heading">{t('Secure checkout with Creem', '通过 Creem 安全结账', 'Pago seguro con Creem', 'Paiement sécurisé avec Creem')}</p>
    <ul className="payment-methods-list">
      <li><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><rect x="2" y="4" width="20" height="16" rx="3"/><path d="M2 9h20M6 15h4"/></svg>{t('Credit / debit card', '信用卡 / 借记卡', 'Tarjeta de crédito / débito', 'Carte de crédit / débit')}</li>
      <li>Apple Pay</li><li>Google Pay</li><li>{t('Alipay', '支付宝', 'Alipay', 'Alipay')}</li>
    </ul>
    <p>{t('Available methods depend on your location, billing address and device. Card acceptance is subject to checkout and your card issuer’s approval.',
      '可用方式取决于所在地区、账单地址及设备。银行卡是否可用，以结账页面及发卡行验证结果为准。',
      'Los métodos disponibles dependen de tu ubicación, dirección de facturación y dispositivo. La aceptación de tu tarjeta está sujeta al proceso de pago y a la autorización de tu banco.',
      'Les moyens disponibles dépendent de votre pays, de votre adresse de facturation et de votre appareil. L’acceptation de votre carte dépend du paiement et de l’autorisation de votre banque.')}</p>
    <details>
      <summary>{t('Which cards can I use? What if payment fails?', '我的银行卡能用吗？付款失败怎么办？', '¿Qué tarjetas puedo usar? ¿Y si falla el pago?', 'Quelles cartes utiliser ? Que faire en cas d’échec ?')}</summary>
      <dl>
        <dt>{t('Check the network on your card', '查看卡面上的卡组织标识', 'Comprueba la red de tu tarjeta', 'Vérifiez le réseau de votre carte')}</dt>
        <dd>{t('Visa and Mastercard are card networks, not bank names. A card issued locally may also use an international network. Your bank may need to enable online or international payments and ask you to complete 3-D Secure verification.',
          'Visa、Mastercard 是卡组织，不是银行名称。本地银行发行的卡也可能使用国际卡组织；可能需要开通网上或跨境支付，并完成银行的 3-D Secure 验证。',
          'Visa y Mastercard son redes de tarjetas, no bancos. Una tarjeta de tu banco local también puede usar una red internacional. Puede ser necesario activar los pagos por internet o internacionales y completar la verificación 3-D Secure.',
          'Visa et Mastercard sont des réseaux de cartes, pas des banques. Une carte émise par votre banque peut utiliser un réseau international. Votre banque peut demander l’activation des paiements en ligne ou internationaux et une authentification 3-D Secure.')}</dd>
        <dt>{t('China · UnionPay', '中国 · 银联 UnionPay', 'China · UnionPay', 'Chine · UnionPay')}</dt>
        <dd>{t('UnionPay acceptance has not been confirmed for this checkout. If Alipay appears, you can choose it instead; Alipay availability does not confirm direct UnionPay card acceptance.',
          '当前尚未确认此收银台支持银联卡。若结账时显示支付宝，可选择支付宝；支持支付宝不等于支持直接输入银联卡付款。',
          'No se ha confirmado la aceptación de UnionPay en este pago. Si aparece Alipay, puedes elegirlo; que Alipay esté disponible no confirma que se acepten tarjetas UnionPay directamente.',
          'L’acceptation d’UnionPay n’est pas confirmée pour ce paiement. Si Alipay est proposé, vous pouvez le choisir ; sa disponibilité ne confirme pas l’acceptation directe des cartes UnionPay.')}</dd>
        <dt>{t('Spain · bank cards and Bizum', '西班牙 · 银行卡与 Bizum', 'España · tarjetas y Bizum', 'Espagne · cartes et Bizum')}</dt>
        <dd>{t('For a Spanish bank card, check whether it carries Visa or Mastercard. Bizum is a separate payment method; its availability has not been confirmed here.',
          '西班牙银行发行的卡可查看是否带 Visa 或 Mastercard 标识。Bizum 是另一种支付方式，当前尚未确认此收银台支持。',
          'Comprueba si tu tarjeta lleva el logotipo de Visa o Mastercard. Bizum es un método distinto; su disponibilidad no está confirmada en este pago.',
          'Pour une carte espagnole, vérifiez la présence du logo Visa ou Mastercard. Bizum est un moyen de paiement distinct dont la disponibilité n’est pas confirmée ici.')}</dd>
        <dt>{t('France · Cartes Bancaires (CB)', '法国 · Cartes Bancaires（CB）', 'Francia · Cartes Bancaires (CB)', 'France · Cartes Bancaires (CB)')}</dt>
        <dd>{t('Some French CB cards also carry Visa or Mastercard. Check the logos on your card and ask your bank about international online payments. Direct acceptance of the CB network has not been confirmed here.',
          '部分法国 CB 卡同时带 Visa 或 Mastercard 标识。请查看卡面并向银行确认能否跨境网付；当前尚未确认此收银台直接支持 CB 网络。',
          'Algunas tarjetas francesas CB también llevan Visa o Mastercard. Comprueba los logotipos y consulta a tu banco sobre pagos internacionales por internet. La aceptación directa de la red CB no está confirmada aquí.',
          'Certaines cartes CB portent aussi le logo Visa ou Mastercard. Vérifiez les logos et les paiements internationaux en ligne auprès de votre banque. L’acceptation directe du réseau CB n’est pas confirmée ici.')}</dd>
        <dt>{t('If your payment does not go through', '付款未完成时', 'Si el pago no se completa', 'Si le paiement n’aboutit pas')}</dt>
        <dd>{t('Follow the message in Creem checkout. Check card details and bank verification, or choose another displayed method. If your bank shows a charge but your package is missing, check your account and contact support before paying again. We cannot see your full card number or invent a reason when your bank provides none.',
          '优先按 Creem 收银台的具体提示处理：检查卡片信息、完成银行验证，或选择页面上显示的其他方式。若银行显示已扣款但套餐未到账，请先查账户并联系客服，再决定是否重新支付。不要向客服提供完整卡号或安全码。',
          'Sigue el mensaje de Creem: revisa los datos, completa la verificación bancaria o elige otro método mostrado. Si tu banco muestra un cargo pero falta tu paquete, revisa tu cuenta y contacta con soporte antes de volver a pagar. No compartas el número completo de tarjeta ni el código de seguridad.',
          'Suivez le message de Creem : vérifiez les données, terminez l’authentification bancaire ou choisissez un autre moyen proposé. Si un débit apparaît sans portraits, vérifiez votre compte et contactez l’assistance avant de repayer. Ne communiquez ni le numéro complet ni le cryptogramme de votre carte.')}</dd>
      </dl>
      <a href="https://docs.creem.io/merchant-of-record/finance/payment-methods" target="_blank" rel="noopener noreferrer">{t('Creem payment methods ↗', 'Creem 支付方式说明 ↗', 'Métodos de pago de Creem ↗', 'Moyens de paiement Creem ↗')}</a>
    </details>
  </section>;
}
