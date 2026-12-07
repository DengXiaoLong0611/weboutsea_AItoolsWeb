const supportEmail = 'support@pet-with-me.com';
const backupEmail = 'hero19950611@gmail.com';

export function SupportContacts({ zh, language = zh ? 'zh' : 'en' }: { zh: boolean; language?: AccountLanguage }) {
  const t = accountText(language);
  return <>
    <a href={`mailto:${supportEmail}`}>{supportEmail}</a>
    {' '}
    <a href={`mailto:${backupEmail}`}>
      {t('Backup email ', '备用邮箱 ', 'Correo alternativo ', 'E-mail secondaire ')}{backupEmail}
    </a>
  </>;
}
import { accountText, type AccountLanguage } from '@/lib/account-language';
