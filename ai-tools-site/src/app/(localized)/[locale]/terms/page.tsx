import Link from 'next/link';
import { notFound } from 'next/navigation';
import { isLocale } from '@/lib/i18n';
import { SupportContacts } from '@/components/support-contacts';

export default async function TermsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const zh = locale === 'zh';
  return <main lang={locale} style={{ maxWidth: 760, margin: '0 auto', padding: '3rem 1.25rem', lineHeight: 1.75 }}>
    <Link href={`/${locale}`}>← Pet With Me</Link>
    <h1>{zh ? '服务条款' : 'Terms of Service'}</h1>
    <p>{zh ? 'Pet With Me 根据你提供的照片生成 AI 肖像和手绘图。上传前，请确认你有权使用这些照片，并已获得照片中人物的同意。生成结果可能与原照有差异。' :
      'Pet With Me generates AI portraits and illustrations from your photos. Upload only photos you have permission to use, and obtain consent from the people pictured. Generated results may differ from the originals.'}</p>
    <h2>{zh ? '一次性套餐与免费重做' : 'One-time purchases and redos'}</h2>
    <p>{zh ? '每个相册最多免费预览 3 张带水印合照。Creem 显示结账总额并收款。每解锁一张无水印原片或生成一张付费手绘，使用一个名额。付费生成失败会尝试恢复名额，如未恢复请联系支持。' :
      'Preview up to three watermarked portraits per gallery. Creem shows the final total and processes payment. Each original unlocked or paid illustration generated uses one selection. We attempt to restore it after a failed paid generation. Contact support if it is missing.'}</p>
    <p>{zh ? '单张、三张和六张新套餐分别含 1、2、3 次免费重做。在账户最近付款记录中联系支持，说明希望调整的照片。核对订单后我们会补回相应名额。请重新上传照片并选择替换原片。生成失败的重试不占重做次数。' :
      'New packages of 1, 3 and 6 originals include 1, 2 and 3 free redos respectively. Request a redo from Recent payments and describe the portrait. After order verification, support restores a selection for your replacement. Upload your photos again to create a new version. Retrying a failed generation does not count as a redo.'}</p>
    <h2>{zh ? '下载与照片保存' : 'Downloads and photo storage'}</h2>
    <p>{zh ? '已解锁的肖像，可以由生成它的登录账号从当前相册下载无水印原图。下载或重复下载免费。旧的水印预览仍按原订单的下载权限处理。请及时保存成片，特别是手绘结果的临时下载链接。' :
      'The signed-in account that unlocked a portrait can download the watermark-free original from its current gallery. Downloads and repeat downloads are free. Older watermarked previews follow their original order permissions. Save your finished images promptly, especially illustrations with temporary download links.'}</p>
    <p>{zh ? '关于照片保存期限、相册删除及仍需保留的付款记录，请阅读' : 'For retention, gallery deletion and payment records we may need to keep, see the '}
      <Link href={`/${locale}/privacy`}>{zh ? '隐私政策' : 'Privacy Policy'}</Link>。
    </p>
    <h2>{zh ? '使用规则与联系' : 'Acceptable use and contact'}</h2>
    <p><Link href={`/${locale}/acceptable-use`}>{zh ? 'AI 可接受使用规则' : 'AI Acceptable Use Policy'}</Link></p>
    <p>{zh ? '账单、套餐、下载或删除相关问题：' : 'For billing, packages, downloads or deletion, email '}<SupportContacts zh={zh} /></p>
  </main>;
}
