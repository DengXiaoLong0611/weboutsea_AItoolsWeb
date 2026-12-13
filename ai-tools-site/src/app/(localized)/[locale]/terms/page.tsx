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
    <h2>{zh ? '购买、扣点和生成失败' : 'Purchases, credits and failed generations'}</h2>
    <p>{zh ? '点数是站内生成额度。购买前，结账页会显示价格和商品信息。付款由 Creem 处理，到账点数加入购买账号的生成钱包。付费手绘每次生成扣 1 点。人宠融合的带水印预览免费，无水印原片按张解锁，结果页会显示所需点数。若扣点后生成失败，系统会尝试撤销原扣款。点数未恢复时，请联系支持并提供生成时间。' :
      'Credits are used to generate images on this site. Checkout shows the price and product details before payment. Creem processes payment and adds the purchased credits to the buying account’s wallet. Paid illustrations use 1 credit per generation. Watermarked portrait previews are free, and the results page shows the credits needed to unlock each watermark-free original. If generation fails after the debit, we attempt to reverse it. If your balance does not recover, contact support with the generation time.'}</p>
    <h2>{zh ? '下载与照片保存' : 'Downloads and photo storage'}</h2>
    <p>{zh ? '通过点数成功生成的肖像，可以由生成它的登录账号从当前相册下载无水印原图。下载或重复下载不扣点。旧的水印预览仍按原订单的下载权限处理。请及时保存成片，特别是手绘结果的临时下载链接。' :
      'The signed-in account that generated a portrait with credits can download the watermark-free original from its current gallery. Downloads and repeat downloads do not spend credits. Older watermarked previews follow their original order permissions. Save your finished images promptly, especially illustrations with temporary download links.'}</p>
    <p>{zh ? '关于照片保存期限、相册删除及仍需保留的付款记录，请阅读' : 'For retention, gallery deletion and payment records we may need to keep, see the '}
      <Link href={`/${locale}/privacy`}>{zh ? '隐私政策' : 'Privacy Policy'}</Link>。
    </p>
    <h2>{zh ? '使用规则与联系' : 'Acceptable use and contact'}</h2>
    <p><Link href={`/${locale}/acceptable-use`}>{zh ? 'AI 可接受使用规则' : 'AI Acceptable Use Policy'}</Link></p>
    <p>{zh ? '账单、点数、下载或删除相关问题：' : 'For billing, credits, downloads or deletion, email '}<SupportContacts zh={zh} /></p>
  </main>;
}
