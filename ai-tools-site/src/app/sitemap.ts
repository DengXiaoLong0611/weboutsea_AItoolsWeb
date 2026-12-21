import type { MetadataRoute } from 'next';

const ORIGIN = 'https://pet-with-me.com';
const PATHS = [
  '',
  '/tools/pet-portrait',
  '/tools/pet-portrait/looks',
  '/gift',
  '/memorial',
  '/dog-portrait',
  '/cat-portrait',
];

export default function sitemap(): MetadataRoute.Sitemap {
  return PATHS.flatMap(path =>
    (['en', 'zh'] as const).map(locale => ({
      url: `${ORIGIN}/${locale}${path}`,
      alternates: {
        languages: {
          en: `${ORIGIN}/en${path}`,
          'zh-CN': `${ORIGIN}/zh${path}`,
        },
      },
    }))
  );
}
