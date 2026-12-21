export const SITE_ORIGIN = 'https://pet-with-me.com';

export const SITEMAP_PATHS = [
  '',
  '/tools/pet-portrait',
  '/tools/pet-portrait/looks',
  '/gift',
  '/memorial',
  '/dog-portrait',
  '/cat-portrait',
] as const;

export function localizedAlternates(path: string, locale: 'en' | 'zh') {
  const suffix = path === '/' ? '' : path;
  const en = `/en${suffix}`;
  const zh = `/zh${suffix}`;
  return {
    canonical: locale === 'zh' ? zh : en,
    languages: {
      en,
      'zh-CN': zh,
      'x-default': en,
    },
  };
}

export function buildSitemapEntries(paths: readonly string[] = SITEMAP_PATHS, origin = SITE_ORIGIN) {
  return paths.flatMap(path => {
    const suffix = path === '/' ? '' : path;
    const enUrl = `${origin}/en${suffix}`;
    const zhUrl = `${origin}/zh${suffix}`;
    const languages = {
      en: enUrl,
      'zh-CN': zhUrl,
      'x-default': enUrl,
    };
    return [
      { url: enUrl, alternates: { languages } },
      { url: zhUrl, alternates: { languages } },
    ];
  });
}
