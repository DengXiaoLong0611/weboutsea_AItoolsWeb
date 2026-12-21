import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import sitemap from '../src/app/sitemap.ts';

test('sitemap includes both en and zh gift landing pages with bilingual alternates', () => {
  const entries = sitemap();
  const urls = entries.map(entry => entry.url);
  assert.ok(entries.length >= 8);
  assert.ok(urls.includes('https://pet-with-me.com/en/gift'));
  assert.ok(urls.includes('https://pet-with-me.com/zh/gift'));
  for (const locale of ['en', 'zh']) {
    const entry = entries.find(item => item.url === `https://pet-with-me.com/${locale}/gift`);
    assert.deepEqual(entry?.alternates?.languages, {
      en: 'https://pet-with-me.com/en/gift',
      'zh-CN': 'https://pet-with-me.com/zh/gift',
    });
  }
});

test('gift page sets self canonical, hreflang, social metadata, and avoids internal utm_ parameters', () => {
  const source = readFileSync(new URL('../src/app/(localized)/[locale]/gift/page.tsx', import.meta.url), 'utf8');
  assert.match(source, /canonical:\s*url/);
  assert.match(source, /en:\s*'\/en\/gift'/);
  assert.match(source, /'zh-CN':\s*'\/zh\/gift'/);
  assert.match(source, /'x-default':\s*'\/en\/gift'/);
  assert.match(source, /openGraph:/);
  assert.match(source, /twitter:/);
  assert.doesNotMatch(source, /utm_/);
  assert.match(source, /from=gift/);
});

test('homepage navigation links directly to the same-language gift page', () => {
  const source = readFileSync(new URL('../src/components/pet-portrait.tsx', import.meta.url), 'utf8');
  assert.match(source, /href=\{\`\/\$\{locale\}\/gift\`\}/);
});
