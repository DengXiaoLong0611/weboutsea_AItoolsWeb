import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { notFound } from "next/navigation";
import { isLocale } from "@/lib/i18n";
import { validSiteUrl } from "@/lib/supabase/policy";
import { AnalyticsScript } from "@/components/analytics-script";
import "../../globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export function generateStaticParams() {
  return [{ locale: "en" }, { locale: "zh" }];
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return {
    metadataBase: new URL(validSiteUrl(process.env.NEXT_PUBLIC_SITE_URL) ?? "http://localhost:3000"),
    title: "Pet With Me",
    description: locale === "en"
      ? "Create portraits of you and your pet, hand-drawn illustrations and digital photo keepsakes."
      : "制作人宠融合肖像、宠物手绘与数字相框相册。",
    icons: {
      icon: [
        { url: "/icon-96.png", sizes: "96x96", type: "image/png" },
        { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
        { url: "/favicon.ico", sizes: "any" },
      ],
      shortcut: "/favicon.ico",
      apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
    },
    alternates: {
      canonical: `/${locale}`,
      languages: { en: "/en", "zh-CN": "/zh", "x-default": "/en" },
    },
    other: {
      "p:domain_verify": "6052a318d02f421f5f24e943873de7eb",
    },
  };
}

export default async function Layout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return <html lang={locale === "zh" ? "zh-CN" : "en"} className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
    <body className="min-h-full flex flex-col">
      <AnalyticsScript />
      {children}
    </body>
  </html>;
}
