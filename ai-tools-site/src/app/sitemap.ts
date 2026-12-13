import type { MetadataRoute } from 'next';

export default function sitemap(): MetadataRoute.Sitemap {
  return ['', '/tools/pet-portrait', '/tools/pet-portrait/looks'].flatMap(path =>
    ['en', 'zh'].map(locale => ({ url: 'https://pet-with-me.com/' + locale + path }))
  );
}
