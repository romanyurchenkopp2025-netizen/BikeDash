/* Динамічний рендер каталогу (bikes/) і відгуків (головна) з data.json (js/main.js, fetch + async/await) */
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { loadPage, readJson, flush } from './helpers.mjs';

const data = readJson('data.json');
const okResponse = (body) => ({ ok: true, status: 200, json: async () => structuredClone(body) });

async function pageWithFetch(page, fetchImpl, extra = {}) {
  const urls = [];
  const w = await loadPage({
    page,
    scripts: page === 'index.html' ? ['js/widget.js', 'js/main.js'] : ['js/main.js'],
    ...extra,
    beforeScripts: (win) => {
      win.fetch = async (url, options) => { urls.push(String(url)); return fetchImpl(url, options); };
      win.console.error = () => {}; // очікувані помилки в негативних тестах не засмічують вивід
      win.console.warn = () => {};
    }
  });
  await flush();
  return { w, urls };
}

describe('рендер з data.json', () => {
  test('сторінка каталогу: картки з\'являються, скелетони зникають; data.json береться з кореня сайту', async () => {
    const { w, urls } = await pageWithFetch('bikes/index.html', async () => okResponse(data));
    const cards = [...w.document.querySelectorAll('#bike-grid .bike-card')];
    assert.equal(cards.length, data.bikes.length);
    assert.deepEqual(cards.map((c) => c.dataset.bike), data.bikes.map((b) => b.calculatorName));
    assert.equal(w.document.getElementById('bike-grid').hasAttribute('aria-busy'), false);
    assert.equal(w.document.querySelectorAll('.skeleton-card').length, 0);
    assert.deepEqual(urls, ['http://localhost/data.json'], 'не bikes/data.json');
  });

  test('головна: відгуки рендеряться', async () => {
    const { w } = await pageWithFetch('index.html', async () => okResponse(data));
    assert.equal(w.document.querySelectorAll('#reviews-list .swiper-slide figure').length, data.reviews.length);
  });

  test('сторінки без каталогу й відгуків не завантажують data.json', async () => {
    for (const page of ['how-it-works/index.html', 'stations/index.html', 'help/index.html']) {
      const { urls } = await pageWithFetch(page, async () => okResponse(data));
      assert.deepEqual(urls, [], page);
    }
  });

  test('картка в каталозі веде на калькулятор головної з обраною моделлю', async () => {
    const { w } = await pageWithFetch('bikes/index.html', async () => okResponse(data));
    const link = w.document.querySelector('.bike-card[data-bike="City Commuter"] .bike-card__title a');
    const url = new URL(link.href);
    assert.equal(url.pathname, '/index.html');
    assert.equal(url.searchParams.get('bike'), 'City Commuter');
    assert.equal(url.hash, '#calculator');
  });

  test('головна з ?bike=…: модель одразу обрана в калькуляторі', async () => {
    const { w } = await pageWithFetch('index.html', async () => okResponse(data), { query: '?bike=City%20Commuter#calculator' });
    assert.equal(w.document.getElementById('bike-city').checked, true);
    assert.notEqual(w.document.getElementById('summary-total').textContent.replace(/\s/g, ''), '0₴');
  });

  test('некоректний запис пропускається, решта рендериться', async () => {
    const broken = structuredClone(data);
    broken.bikes.push({ title: 'Без ціни' });
    const { w } = await pageWithFetch('bikes/index.html', async () => okResponse(broken));
    assert.equal(w.document.querySelectorAll('#bike-grid .bike-card').length, data.bikes.length);
  });

  test('HTML у даних не виконується, а показується як текст (захист від XSS)', async () => {
    const evil = structuredClone(data);
    evil.reviews[0].name = '<img src=x onerror="window.hacked=1">';
    const { w } = await pageWithFetch('index.html', async () => okResponse(evil));
    assert.equal(w.document.querySelector('#reviews-list img[src="x"]'), null);
    assert.match(w.document.getElementById('reviews-list').textContent, /<img src=x/);
  });

  test('помилка сервера: повідомлення й кнопка повтору; повтор завантажує дані', async () => {
    let calls = 0;
    const { w } = await pageWithFetch('bikes/index.html', async () => {
      calls += 1;
      return calls === 1 ? { ok: false, status: 500, json: async () => ({}) } : okResponse(data);
    });
    const errorBox = w.document.getElementById('bike-grid-error');
    assert.equal(errorBox.hidden, false);
    assert.equal(w.document.getElementById('bike-grid').hidden, true);

    errorBox.querySelector('[data-retry]').click();
    await flush();
    assert.equal(errorBox.hidden, true);
    assert.equal(w.document.querySelectorAll('#bike-grid .bike-card').length, data.bikes.length);
    assert.equal(calls, 2);
  });
});
