import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import sitemap from '../src/app/sitemap.ts';
import { isScene } from '../src/lib/pet-portrait/catalog.ts';
import { OCCASIONS, OCCASION_SLUGS } from '../src/lib/pet-portrait/occasions.ts';

test('sitemap expands to 14 bilingual SEO entry URLs including all occasion landing pages', () => {
  const entries = sitemap();
  const urls = entries.map(entry => entry.url);
  assert.equal(entries.length, 14);
  for (const slug of OCCASION_SLUGS) {
    assert.ok(urls.includes(`https://pet-with-me.com/en/${slug}`), `missing /en/${slug}`);
    assert.ok(urls.includes(`https://pet-with-me.com/zh/${slug}`), `missing /zh/${slug}`);
  }
});

test('all occasion configs reference valid catalog scenes and unique bilingual titles', () => {
  const seenEn = new Set();
  const seenZh = new Set();
  for (const slug of OCCASION_SLUGS) {
    const config = OCCASIONS[slug];
    assert.equal(isScene(config.defaultLook), true, `${slug} defaultLook must exist in catalog`);
    assert.equal(seenEn.has(config.en.seoTitle), false);
    assert.equal(seenZh.has(config.zh.seoTitle), false);
    seenEn.add(config.en.seoTitle);
    seenZh.add(config.zh.seoTitle);
    assert.ok(config.en.faqs.length >= 3);
    assert.ok(config.zh.faqs.length >= 3);
  }
});

test('occasion landing component avoids internal utm_ params and homepage links to every occasion', () => {
  const landing = readFileSync(new URL('../src/components/occasion-landing.tsx', import.meta.url), 'utf8');
  assert.doesNotMatch(landing, /utm_/);
  assert.match(landing, /from=\$\{slug\}/);

  const home = readFileSync(new URL('../src/components/pet-portrait.tsx', import.meta.url), 'utf8');
  for (const slug of OCCASION_SLUGS) {
    assert.match(home, new RegExp(`href=\\{\`\\/\\$\\{locale\\}\\/${slug}\`\\}`));
  }
});
