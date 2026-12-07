import { notFound } from "next/navigation";
import PetPortrait from "@/components/pet-portrait";
import { isLocale } from "@/lib/i18n";

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return <PetPortrait locale={locale} home />;
}
