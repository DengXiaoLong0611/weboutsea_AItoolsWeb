import type { Metadata } from 'next';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { notFound } from 'next/navigation';
import { isLocale } from '@/lib/i18n';
import { sceneIds, scenes, sceneName } from '@/lib/pet-portrait/catalog';
import LookGallery from './look-gallery';
import { Suspense } from 'react';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return { alternates: { canonical: `/${locale}/tools/pet-portrait/looks`, languages: { en: '/en/tools/pet-portrait/looks', 'zh-CN': '/zh/tools/pet-portrait/looks' } }, title: locale === 'zh' ? '选择宠物与主人肖像风格 · Pet With Me' : 'Choose a Portrait Style · Pet With Me' };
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
  return <Suspense fallback={null}><LookGallery locale={locale} looks={looks} /></Suspense>;
}
