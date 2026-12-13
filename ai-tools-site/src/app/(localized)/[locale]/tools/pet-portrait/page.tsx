import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import PetPortrait from '@/components/pet-portrait';
import { isLocale } from '@/lib/i18n';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const zh = locale === 'zh';
  const title = zh ? 'AI 人宠合照｜两张单照合成一张肖像 · Pet With Me' : 'AI Pet Portraits From Two Separate Photos | Pet With Me';
  const description = zh ? '上传一张本人照片和一张宠物照片，每个相册最多免费预览 3 张带水印合照。登录后可选 1、3 或 6 张无水印原片。' : 'Turn separate photos of you and your pet into one portrait. Preview up to three watermarked images per gallery for free. Choose 1, 3 or 6 watermark-free originals.';
  const url = `/${locale}/tools/pet-portrait`;
  const images = [{ url: '/tools/pet-portrait/guide-result.webp', alt: zh ? 'AI 人宠合照示例' : 'AI portrait of a person with their pet' }];
  return {
    title, description,
    openGraph: { title, description, url, siteName: 'Pet With Me', images, type: 'website' },
    twitter: { card: 'summary_large_image', title, description, images },
    alternates: { canonical: url, languages: { en: '/en/tools/pet-portrait', 'zh-CN': '/zh/tools/pet-portrait', 'x-default': '/en/tools/pet-portrait' } },
  };
}

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return <PetPortrait locale={locale} />;
}
