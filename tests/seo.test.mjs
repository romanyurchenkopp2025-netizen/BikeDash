/* SEO та аналітика: Open Graph, картка X/Twitter, JSON-LD, Vercel Analytics, sitemap */
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { readText } from './helpers.mjs';

import { PAGES as PAGE_FILES } from '../scripts/pages.mjs';

// файл → канонічна адреса: bikes/index.html → https://bikedash.vercel.app/bikes/
const PAGES = Object.fromEntries(PAGE_FILES.map((f) => [f, 'https://bikedash.vercel.app/' + f.replace(/index\.html$/, '')]));

for (const [file, url] of Object.entries(PAGES)) {
  describe(`метатеги: ${file}`, () => {
    const doc = new JSDOM(readText(file)).window.document;
    const meta = (attr, name) => doc.querySelector(`meta[${attr}="${name}"]`)?.getAttribute('content');

    test('title, description і canonical', () => {
      assert.ok(doc.title.length >= 10 && doc.title.length <= 70, 'довжина title 10–70');
      const description = meta('name', 'description');
      assert.ok(description && description.length >= 50 && description.length <= 170, 'довжина description 50–170');
      assert.equal(doc.querySelector('link[rel="canonical"]')?.getAttribute('href'), url);
    });

    test('Open Graph: усі обов\'язкові теги, абсолютна адреса картинки 1200×630', () => {
      ['og:title', 'og:description', 'og:type', 'og:url', 'og:image', 'og:image:alt', 'og:site_name', 'og:locale']
        .forEach((name) => assert.ok(meta('property', name), `є ${name}`));
      assert.equal(meta('property', 'og:url'), url);
      assert.match(meta('property', 'og:image'), /^https:\/\//);
      assert.equal(meta('property', 'og:image:width'), '1200');
      assert.equal(meta('property', 'og:image:height'), '630');
    });

    test('картка X/Twitter: summary_large_image', () => {
      assert.equal(meta('name', 'twitter:card'), 'summary_large_image');
      ['twitter:title', 'twitter:description', 'twitter:image'].forEach((name) => assert.ok(meta('name', name), `є ${name}`));
    });

    test('підключено Vercel Web Analytics (через js/analytics.min.js, а не напряму)', () => {
      assert.ok(doc.querySelector('script[src$="js/analytics.min.js"][defer]'));
      assert.equal(doc.querySelector('script[src*="/_vercel/insights/"]'), null, 'прямий тег дає 404 локально');
    });
  });
}

describe('структуровані дані та sitemap', () => {
  test('JSON-LD на головній — валідний JSON з типом LocalBusiness', () => {
    const doc = new JSDOM(readText('index.html')).window.document;
    const block = doc.querySelector('script[type="application/ld+json"]');
    assert.ok(block, 'є блок JSON-LD');
    const ld = JSON.parse(block.textContent);
    assert.equal(ld['@context'], 'https://schema.org');
    assert.equal(ld['@type'], 'LocalBusiness');
    assert.ok(ld.name && ld.address && ld.telephone);
  });

  test('sitemap.xml містить обидві сторінки', () => {
    const sitemap = readText('sitemap.xml');
    Object.values(PAGES).forEach((url) => assert.ok(sitemap.includes(`<loc>${url}</loc>`), url));
  });
});
