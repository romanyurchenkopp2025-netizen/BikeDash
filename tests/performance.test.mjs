/* Lighthouse: Performance і Best Practices — те, що легко зламати непомітно */
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { JSDOM } from 'jsdom';
import { transformSync } from 'esbuild';
import { ROOT, readText, readJson, loadPage } from './helpers.mjs';

const PAGES = ['index.html', 'feedback-form/index.html'];
const docOf = (file) => new JSDOM(readText(file)).window.document;
const csp = () => readJson('vercel.json').headers
  .flatMap((rule) => rule.headers.map((h) => ({ source: rule.source, ...h })))
  .find((h) => h.key === 'Content-Security-Policy');

describe('блокувальні ресурси й CSP', () => {
  const themeCode = transformSync(readText('js/theme.js'), { loader: 'js', minify: true }).code.trim();
  const themeHash = `'sha256-${createHash('sha256').update(themeCode).digest('base64')}'`;

  for (const file of PAGES) {
    test(`${file}: скрипт теми вбудований і збігається з js/theme.js (запустіть npm run build:js)`, () => {
      const inline = docOf(file).querySelector('head script[data-inline-theme]');
      assert.ok(inline, 'є вбудований скрипт теми');
      assert.equal(inline.textContent, themeCode);
    });

    test(`${file}: один файл стилів, без Tailwind Play CDN і сторонніх скриптів`, () => {
      const doc = docOf(file);
      assert.equal(doc.querySelectorAll('link[rel="stylesheet"]').length, 1);
      assert.equal(doc.querySelector('script[src*="cdn.tailwindcss.com"]'), null);
      const external = [...doc.querySelectorAll('script[src]')].filter((s) => /^(https?:)?\/\//.test(s.getAttribute('src')));
      assert.deepEqual(external.map((s) => s.src), []);
      const blocking = [...doc.querySelectorAll('script[src]')].filter((s) => !s.defer && !s.async);
      assert.deepEqual(blocking.map((s) => s.getAttribute('src')), [], 'усі зовнішні скрипти з defer/async');
      const inlineOther = [...doc.querySelectorAll('script:not([src]):not([data-inline-theme]):not([type="application/ld+json"])')];
      assert.equal(inlineOther.length, 0, 'інших вбудованих скриптів CSP не дозволяє');
    });

    test(`${file}: посилання target="_blank" мають rel="noopener noreferrer"`, () => {
      docOf(file).querySelectorAll('a[target="_blank"]').forEach((a) => {
        assert.match(a.rel, /noopener/);
        assert.match(a.rel, /noreferrer/);
      });
    });
  }

  test('CSP діє на всіх сторінках і дозволяє вбудований скрипт теми лише за хешем', () => {
    const header = csp();
    assert.equal(header.source, '/(.*)');
    const scriptSrc = header.value.match(/script-src ([^;]*)/)[1].split(/\s+/);
    assert.ok(scriptSrc.includes(themeHash), `у CSP має бути ${themeHash} (запустіть npm run build:js)`);
    assert.ok(!scriptSrc.includes("'unsafe-inline'"));
  });

  test('довгий кеш для шрифтів і версіонованих CSS/JS', () => {
    const cache = Object.fromEntries(readJson('vercel.json').headers
      .flatMap((rule) => rule.headers.filter((h) => h.key === 'Cache-Control').map((h) => [rule.source, h.value])));
    assert.match(cache['/assets/fonts/(.*)'], /max-age=31536000.*immutable/);
    assert.match(cache['/(css|js)/(.*)'], /max-age=31536000.*immutable/);
  });
});

describe('зображення та сторонні iframe', () => {
  const doc = docOf('index.html');

  test('на старті сторінки немає iframe (YouTube і Google Maps — фасади)', () => {
    assert.equal(doc.querySelectorAll('iframe').length, 0);
  });

  test('усі <img> мають width/height; нижче першого екрана — lazy + async', () => {
    doc.querySelectorAll('img').forEach((img) => {
      assert.ok(img.getAttribute('width') && img.getAttribute('height'), img.outerHTML.slice(0, 80));
      if (!img.closest('header')) {
        assert.equal(img.getAttribute('loading'), 'lazy', img.outerHTML.slice(0, 80));
        assert.equal(img.getAttribute('decoding'), 'async');
      }
    });
  });

  test('галерея Fancybox: власні фото, AVIF + WebP, адаптивні (srcset + sizes), файли існують', () => {
    const links = [...doc.querySelectorAll('[data-fancybox="bike-gallery"]')];
    assert.equal(links.length, 3);
    links.forEach((a) => {
      assert.match(a.getAttribute('href'), /^assets\/images\/gallery\/.+\.webp$/, 'повнорозмірне фото — локальний WebP');
      assert.ok(existsSync(join(ROOT, a.getAttribute('href'))), a.getAttribute('href'));
      const avif = a.querySelector('picture source[type="image/avif"]');
      const img = a.querySelector('img');
      assert.ok(avif && img);
      assert.match(avif.getAttribute('srcset'), /400w.*800w/);
      assert.match(img.getAttribute('srcset'), /400w.*800w/);
      assert.ok(img.getAttribute('sizes') && avif.getAttribute('sizes'));
      [avif.getAttribute('srcset'), img.getAttribute('srcset')]
        .flatMap((set) => set.split(',').map((part) => part.trim().split(' ')[0]))
        .forEach((file) => assert.ok(existsSync(join(ROOT, file)), file));
    });
  });
});

describe('фасади вантажать iframe лише за дією користувача', () => {
  const page = () => loadPage({
    scripts: ['js/widget.js', 'js/main.js'],
    beforeScripts: (w) => { w.fetch = async () => ({ ok: false, status: 404, json: async () => ({}) }); w.console.error = () => {}; }
  });

  test('клік на відео створює плеєр youtube-nocookie з автозапуском', async () => {
    const w = await page();
    w.document.querySelector('.video-facade').click();
    const iframe = w.document.querySelector('.video-responsive iframe');
    assert.ok(iframe);
    assert.match(iframe.src, /^https:\/\/www\.youtube-nocookie\.com\/embed\/.+autoplay=1/);
    assert.equal(w.document.querySelector('.video-facade'), null);
  });

  test('вибір станції завантажує мапу саме цієї станції; далі мапа перемикається', async () => {
    const w = await page();
    const pills = [...w.document.querySelectorAll('#station-list .station-pill')];
    pills[1].click();
    const iframe = w.document.getElementById('stations-map-iframe');
    assert.ok(iframe, 'iframe створено');
    assert.equal(iframe.getAttribute('src'), pills[1].dataset.stationMap);
    assert.equal(w.document.getElementById('stations-map-facade'), null);

    pills[0].click();
    assert.equal(w.document.getElementById('stations-map-iframe').getAttribute('src'), pills[0].dataset.stationMap);
  });
});

describe('Vercel Analytics лише на розгорнутому сайті', () => {
  const run = (url) => {
    const w = new JSDOM('<!DOCTYPE html><html><head></head><body></body></html>', { url, runScripts: 'outside-only' }).window;
    w.eval(readText('js/analytics.js'));
    return w;
  };

  for (const url of ['http://127.0.0.1:5500/index.html', 'http://localhost:3000/', 'https://localhost/', 'http://192.168.0.5/']) {
    test(`локально (${url}) скрипт не підключається — немає 404`, () => {
      assert.equal(run(url).document.querySelector('script[src*="_vercel"]'), null);
    });
  }

  test('на https://bikedash.vercel.app підключається /_vercel/insights/script.js', () => {
    const w = run('https://bikedash.vercel.app/');
    assert.ok(w.document.querySelector('script[src="/_vercel/insights/script.js"]'));
    assert.equal(typeof w.va, 'function');
  });
});

describe('структура сторінки', () => {
  test('усі секції всередині <main>, а <main> і футер — у .page (інакше sticky-хедер зникає посеред сторінки)', () => {
    const doc = docOf('index.html');
    const page = doc.querySelector('.page');
    assert.ok(page.contains(doc.getElementById('site-header')));
    assert.ok(page.contains(doc.querySelector('main')));
    assert.ok(page.contains(doc.querySelector('footer')), 'футер у .page');
    const outside = [...doc.querySelectorAll('section')].filter((s) => !s.closest('main'));
    assert.deepEqual(outside.map((s) => s.id || s.className), [], 'секції поза <main>');
  });
});
