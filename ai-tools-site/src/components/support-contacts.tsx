const supportEmail = 'support@pet-with-me.com';
const backupEmail = 'hero19950611@gmail.com';

export function SupportContacts({ zh }: { zh: boolean }) {
  return <>
    <a href={`mailto:${supportEmail}`}>{supportEmail}</a>
    {' '}
    <a href={`mailto:${backupEmail}`}>
      {zh ? '备用邮箱 ' : 'Backup email '}{backupEmail}
    </a>
  </>;
}
