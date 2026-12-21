import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { buildOccasionMetadata, OccasionLanding } from '@/components/occasion-landing';
import { isLocale } from '@/lib/i18n';

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return buildOccasionMetadata('dog-portrait', locale);
}

export default async function DogPortraitPage({ params }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return <OccasionLanding slug="dog-portrait" locale={locale} />;
}
