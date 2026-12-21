import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { buildBreadcrumbSchema, buildHomeSchemas, buildLandingPageSchemas } from '../src/lib/seo-schema.ts';

test('home JSON-LD generates SoftwareApplication with verified price range and FAQPage', () => {
  const schemas = buildHomeSchemas('en', [['How does it work?', 'Upload two photos.']]);
  assert.equal(schemas.length, 2);
  const app = schemas[0];
  assert.equal(app['@type'], 'SoftwareApplication');
  assert.deepEqual(app.offers, {
    '@type': 'AggregateOffer',
    priceCurrency: 'USD',
    lowPrice: '9.99',
    highPrice: '29.99',
    offerCount: 3,
    availability: 'https://schema.org/InStock',
  });
  const faq = schemas[1];
  assert.equal(faq['@type'], 'FAQPage');
  assert.equal(faq.mainEntity[0].name, 'How does it work?');
  assert.equal(faq.mainEntity[0].acceptedAnswer.text, 'Upload two photos.');
});

test('landing page JSON-LD builds Product, BreadcrumbList, and optional FAQPage', () => {
  const schemas = buildLandingPageSchemas({
    locale: 'zh',
    path: '/zh/gift',
    name: '送爸妈一张和宠物的合照',
    description: '测试描述',
    breadcrumbs: [
      { name: 'Pet With Me', path: '/zh' },
      { name: '礼物', path: '/zh/gift' },
    ],
    faqs: [['免费预览吗？', '每个相册最多 3 张免费预览。']],
  });
  assert.equal(schemas.length, 3);
  assert.equal(schemas[0]['@type'], 'Product');
  assert.equal(schemas[1]['@type'], 'BreadcrumbList');
  assert.equal(schemas[2]['@type'], 'FAQPage');
});

test('breadcrumb schema outputs 1-based positions with absolute URLs', () => {
  const breadcrumb = buildBreadcrumbSchema([
    { name: 'Home', path: '/en' },
    { name: 'Looks', path: '/en/tools/pet-portrait/looks' },
  ]);
  assert.equal(breadcrumb.itemListElement[0].position, 1);
  assert.equal(breadcrumb.itemListElement[0].item, 'https://pet-with-me.com/en');
  assert.equal(breadcrumb.itemListElement[1].position, 2);
  assert.equal(breadcrumb.itemListElement[1].item, 'https://pet-with-me.com/en/tools/pet-portrait/looks');
});

test('homepage and tool studio page have distinct SEO titles to prevent cannibalization', () => {
  const home = readFileSync(new URL('../src/app/(localized)/[locale]/page.tsx', import.meta.url), 'utf8');
  const studio = readFileSync(new URL('../src/app/(localized)/[locale]/tools/pet-portrait/page.tsx', import.meta.url), 'utf8');
  const homeTitle = home.match(/const title = ([^;]+);/)?.[1];
  const studioTitle = studio.match(/const title = ([^;]+);/)?.[1];
  assert.ok(homeTitle && studioTitle);
  assert.notEqual(homeTitle, studioTitle);
});
