import Link from 'next/link';
import { notFound } from 'next/navigation';
import { isLocale } from '@/lib/i18n';
import { supportEmail } from '@/lib/support';

export default async function AcceptableUsePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const zh = locale === 'zh';
  const prohibited = zh ? [
    '色情、裸露或其他不适合工作场合（NSFW）的内容，包括未经同意的私密内容及任何涉及未成年人的性化内容。',
    '鼓励或描绘严重伤害、暴力威胁、虐待动物、仇恨、骚扰或剥削的内容。',
    '未经同意冒用他人形象、制作欺骗性身份材料，或侵犯隐私、肖像权和知识产权。',
    '尝试绕过内容审核、访问限制或其他安全保护措施。',
  ] : [
    'Pornography, nudity, or other NSFW content, including non-consensual intimate content and any sexualized content involving minors.',
    'Content that promotes or depicts serious harm, violent threats, animal abuse, hate, harassment, or exploitation.',
    'Non-consensual impersonation, deceptive identity materials, or violations of privacy, likeness, or intellectual property rights.',
    'Attempts to bypass content moderation, access controls, or other safeguards.',
  ];
  return <main lang={locale} style={{ maxWidth: 760, margin: '0 auto', padding: '3rem 1.25rem', lineHeight: 1.75 }}>
    <Link href={`/${locale}`}>← Pet With Me</Link>
    <h1>{zh ? 'AI 可接受使用规则' : 'AI Acceptable Use Policy'}</h1>
    <p>{zh ? '这些规则适用于 Pet With Me 的照片上传和生成请求。禁止以下用途：' : 'These rules apply to uploads and generation requests on Pet With Me. The following uses are prohibited:'}</p>
    <ul style={{ listStyle: 'disc', paddingInlineStart: '1.5rem' }}>{prohibited.map(rule => <li key={rule}>{rule}</li>)}</ul>
    <p>{zh ? '生成提示词会在生成前经过内容审核。未通过审核的请求不会继续生成。' : 'Generation prompts are moderated before images are created. Requests that do not pass moderation will be blocked.'}</p>
    <p>{zh ? '举报违规或咨询规则：' : 'To report abuse or ask about these rules, email '}<a href={`mailto:${supportEmail}`}>{supportEmail}</a></p>
    <Link href={`/${locale}/terms`}>{zh ? '服务条款' : 'Terms of Service'}</Link>
  </main>;
}
