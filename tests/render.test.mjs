/* Динамічний рендер каталогу й відгуків з data.json (js/main.js, fetch + async/await) */
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { loadPage, readJson, flush } from './helpers.mjs';

const data = readJson('data.json');
const okResponse = (body) => ({ ok: true, status: 200, json: async () => structuredClone(body) });

async function pageWithFetch(fetchImpl) {
  return loadPage({
    scripts: ['js/widget.js', 'js/main.js'],
    beforeScripts: (w) => {
      w.fetch = fetchImpl;
      w.console.error = () => {}; // очікувані помилки в негативних тестах не засмічують вивід
      w.console.warn = () => {};
    }
  });
}

describe('рендер з data.json', () => {
  test('успіх: картки й відгуки з\'являються, скелетони зникають', async () => {
    const w = await pageWithFetch(async () => okResponse(data));
    await flush();
    const cards = [...w.document.querySelectorAll('#bike-grid .bike-card')];
    assert.equal(cards.length, data.bikes.length);
    assert.deepEqual(cards.map((c) => c.dataset.bike), data.bikes.map((b) => b.calculatorName));
    assert.equal(w.document.querySelectorAll('#reviews-list .swiper-slide figure').length, data.reviews.length);
    assert.equal(w.document.getElementById('bike-grid').hasAttribute('aria-busy'), false);
    assert.equal(w.document.querySelectorAll('.skeleton-card').length, 0);
  });

  test('клік на «Забронювати» в картці обирає модель у калькуляторі', async () => {
    const w = await pageWithFetch(async () => okResponse(data));
    await flush();
    w.document.querySelector('#bike-grid .bike-card[data-bike="City Commuter"] .bike-card__btn').click();
    assert.equal(w.document.getElementById('bike-city').checked, true);
    assert.ok(w.document.querySelector('.bike-card[data-bike="City Commuter"]').classList.contains('is-selected'));
  });

  test('некоректний запис пропускається, решта рендериться', async () => {
    const broken = structuredClone(data);
    broken.bikes.push({ title: 'Без ціни' });
    const w = await pageWithFetch(async () => okResponse(broken));
    await flush();
    assert.equal(w.document.querySelectorAll('#bike-grid .bike-card').length, data.bikes.length);
  });

  test('HTML у даних не виконується, а показується як текст (захист від XSS)', async () => {
    const evil = structuredClone(data);
    evil.reviews[0].name = '<img src=x onerror="window.hacked=1">';
    const w = await pageWithFetch(async () => okResponse(evil));
    await flush();
    assert.equal(w.document.querySelector('#reviews-list img[src="x"]'), null);
    assert.match(w.document.getElementById('reviews-list').textContent, /<img src=x/);
  });

  test('помилка сервера: повідомлення й кнопка повтору; повтор завантажує дані', async () => {
    let calls = 0;
    const w = await pageWithFetch(async () => {
      calls += 1;
      return calls === 1 ? { ok: false, status: 500, json: async () => ({}) } : okResponse(data);
    });
    await flush();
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
