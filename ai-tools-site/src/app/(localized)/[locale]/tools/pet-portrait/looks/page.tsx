import type { Metadata } from 'next';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { notFound } from 'next/navigation';
import { isLocale } from '@/lib/i18n';
import { sceneIds, scenes, sceneName } from '@/lib/pet-portrait/catalog';
import { JsonLd } from '@/components/json-ld';
import { buildBreadcrumbSchema } from '@/lib/seo-schema';
import LookGallery from './look-gallery';
import { Suspense } from 'react';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const zh = locale === 'zh';
  const title = zh ? '选择宠物与主人肖像风格 · Pet With Me' : 'Choose a Portrait Style · Pet With Me';
  const description = zh
    ? '浏览 100+ 种人宠合照与宠物独照风格，选择你喜欢的场景，用两张单照合成一张自然肖像。'
    : 'Browse 100+ portrait styles for you and your pet, then turn two separate photos into one natural portrait.';
  const url = `/${locale}/tools/pet-portrait/looks`;
  const images = [{ url: '/tools/pet-portrait/guide-result.webp', alt: zh ? 'AI 人宠合照风格示例' : 'AI portrait style example' }];
  return {
    title,
    description,
    openGraph: { title, description, url, siteName: 'Pet With Me', images, type: 'website' },
    twitter: { card: 'summary_large_image', title, description, images },
    alternates: {
      canonical: url,
      languages: { en: '/en/tools/pet-portrait/looks', 'zh-CN': '/zh/tools/pet-portrait/looks', 'x-default': '/en/tools/pet-portrait/looks' },
    },
  };
}

export default async function LooksPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const language = locale === 'zh' ? 'zh' : 'en';
  const looks = sceneIds.map(id => ({
    id,
    name: sceneName(id, language),
    category: scenes[id].category,
    subjects: scenes[id].subjects,
    imageAvailable: existsSync(path.join(process.cwd(), 'public', 'tools', 'pet-portrait', 'scenes', `${id}.webp`)),
  }));
  const breadcrumbs = buildBreadcrumbSchema([
    { name: 'Pet With Me', path: `/${locale}` },
    { name: locale === 'zh' ? '肖像风格库' : 'Portrait Styles', path: `/${locale}/tools/pet-portrait/looks` },
  ]);
  return (
    <>
      <JsonLd data={breadcrumbs} />
      <Suspense fallback={null}><LookGallery locale={locale} looks={looks} /></Suspense>
    </>
  );
}
