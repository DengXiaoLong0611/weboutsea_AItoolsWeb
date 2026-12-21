import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import PetPortrait from '@/components/pet-portrait';
import { JsonLd } from '@/components/json-ld';
import { isLocale } from '@/lib/i18n';
import { buildBreadcrumbSchema } from '@/lib/seo-schema';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const zh = locale === 'zh';
  const title = zh
    ? 'AI 人宠合照制作工作台｜上传两张单照在线生成 · Pet With Me'
    : 'Pet Portrait Studio | Create Your AI Photo Together · Pet With Me';
  const description = zh
    ? '在 Pet With Me 工作台选择影棚、居家或户外风格，上传人物与宠物单照，免费生成最多 3 张预览后再按需解锁高清无水印原片。'
    : 'Open the Pet With Me portrait studio to pick a style, upload two separate photos, generate up to 3 free previews, and unlock watermark-free HD portraits.';
  const url = `/${locale}/tools/pet-portrait`;
  const images = [{ url: '/tools/pet-portrait/guide-result.webp', alt: zh ? 'AI 人宠合照工作台示例' : 'AI portrait studio example' }];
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
  const breadcrumbs = buildBreadcrumbSchema([
    { name: 'Pet With Me', path: `/${locale}` },
    { name: locale === 'zh' ? '合照工作台' : 'Portrait Studio', path: `/${locale}/tools/pet-portrait` },
  ]);
  return (
    <>
      <JsonLd data={breadcrumbs} />
      <PetPortrait locale={locale} />
    </>
  );
}
