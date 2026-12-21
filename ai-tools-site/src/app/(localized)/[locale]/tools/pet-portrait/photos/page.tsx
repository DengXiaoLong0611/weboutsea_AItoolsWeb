import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import PetPortrait from '@/components/pet-portrait';
import { isLocale } from '@/lib/i18n';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const zh = locale === 'zh';
  const url = `/${locale}/tools/pet-portrait/photos`;
  return {
    title: zh ? '上传宠物与主人照片 · Pet With Me' : 'Upload Photos of You & Your Pet · Pet With Me',
    description: zh
      ? '上传一张人物照和一张宠物照，免费生成带水印的人宠合照预览。'
      : 'Upload one photo of a person and one photo of their pet to generate free watermarked portrait previews.',
    alternates: {
      canonical: url,
      languages: { en: '/en/tools/pet-portrait/photos', 'zh-CN': '/zh/tools/pet-portrait/photos', 'x-default': '/en/tools/pet-portrait/photos' },
    },
  };
}

export default async function PhotosPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return <PetPortrait locale={locale} mode="photos" />;
}
