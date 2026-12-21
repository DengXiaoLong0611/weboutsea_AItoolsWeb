import { SITE_ORIGIN } from './seo.ts';
import { portraitPlans } from './creem/offer.ts';

export type FaqItem = readonly [question: string, answer: string];
export type BreadcrumbItem = { name: string; path: string };

export function buildHomeSchemas(locale: 'en' | 'zh', faqs: readonly FaqItem[]) {
  const zh = locale === 'zh';
  const url = `${SITE_ORIGIN}/${locale}`;
  const prices = Object.values(portraitPlans).map(plan => plan.cents / 100);
  const lowPrice = Math.min(...prices).toFixed(2);
  const highPrice = Math.max(...prices).toFixed(2);

  const productSchema = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: 'Pet With Me',
    applicationCategory: 'PhotographyApplication',
    operatingSystem: 'Web',
    url,
    inLanguage: zh ? 'zh-CN' : 'en',
    description: zh
      ? '上传一张本人照片和一张宠物照片，用 AI 合成自然的人宠合照肖像。免费预览最多 3 张，按需一次性购买高清无水印原片。'
      : 'Turn separate photos of you and your pet into one natural AI portrait. Preview up to 3 watermarked images for free and unlock HD originals with a one-time package.',
    image: `${SITE_ORIGIN}/tools/pet-portrait/guide-result.webp`,
    offers: {
      '@type': 'AggregateOffer',
      priceCurrency: 'USD',
      lowPrice,
      highPrice,
      offerCount: Object.keys(portraitPlans).length,
      availability: 'https://schema.org/InStock',
    },
  };

  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map(([question, answer]) => ({
      '@type': 'Question',
      name: question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: answer,
      },
    })),
  };

  return [productSchema, faqSchema];
}

export function buildBreadcrumbSchema(items: readonly BreadcrumbItem[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: `${SITE_ORIGIN}${item.path}`,
    })),
  };
}

export function buildLandingPageSchemas(options: {
  locale: 'en' | 'zh';
  path: string;
  name: string;
  description: string;
  image?: string;
  faqs?: readonly FaqItem[];
  breadcrumbs: readonly BreadcrumbItem[];
}) {
  const prices = Object.values(portraitPlans).map(plan => plan.cents / 100);
  const lowPrice = Math.min(...prices).toFixed(2);
  const highPrice = Math.max(...prices).toFixed(2);
  const schemas: Record<string, unknown>[] = [
    {
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: options.name,
      description: options.description,
      image: `${SITE_ORIGIN}${options.image ?? '/tools/pet-portrait/guide-result.webp'}`,
      url: `${SITE_ORIGIN}${options.path}`,
      brand: { '@type': 'Brand', name: 'Pet With Me' },
      offers: {
        '@type': 'AggregateOffer',
        priceCurrency: 'USD',
        lowPrice,
        highPrice,
        offerCount: Object.keys(portraitPlans).length,
        availability: 'https://schema.org/InStock',
      },
    },
    buildBreadcrumbSchema(options.breadcrumbs),
  ];

  if (options.faqs?.length) {
    schemas.push({
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: options.faqs.map(([question, answer]) => ({
        '@type': 'Question',
        name: question,
        acceptedAnswer: { '@type': 'Answer', text: answer },
      })),
    });
  }
  return schemas;
}
