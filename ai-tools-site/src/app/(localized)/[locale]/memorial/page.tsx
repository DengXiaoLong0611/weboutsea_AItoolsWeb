import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { buildOccasionMetadata, OccasionLanding } from '@/components/occasion-landing';
import { isLocale } from '@/lib/i18n';

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return buildOccasionMetadata('memorial', locale);
}

export default async function MemorialPage({ params }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return <OccasionLanding slug="memorial" locale={locale} />;
}
