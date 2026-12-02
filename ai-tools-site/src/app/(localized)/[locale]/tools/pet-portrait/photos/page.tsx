import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import PetPortrait from '@/components/pet-portrait';
import { isLocale } from '@/lib/i18n';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return { title: locale === 'zh' ? '上传宠物与主人照片 · Pet With Me' : 'Upload Photos of You & Your Pet · Pet With Me' };
}

export default async function PhotosPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return <PetPortrait locale={locale} mode="photos" />;
}
