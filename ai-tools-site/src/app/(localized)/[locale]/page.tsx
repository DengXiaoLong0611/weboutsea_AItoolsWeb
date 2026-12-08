import { notFound } from "next/navigation";
import type { Metadata } from "next";
import PetPortrait from "@/components/pet-portrait";
import { isLocale } from "@/lib/i18n";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return locale === "zh" ? {
    title: "Pet With Me：AI 人宠合照与宠物纪念肖像",
    description: "用你和宠物的两张单照制作一张 AI 合照。即使从未拍过合照，也能用珍藏的照片纪念你们的陪伴。",
  } : {
    title: "Pet With Me: AI Portraits of You and Your Pet",
    description: "No photo together with your pet? Turn a photo of you and a photo of your pet into one AI portrait. Choose a style and make a keepsake worth framing.",
  };
}

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return <PetPortrait locale={locale} home />;
}
