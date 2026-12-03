/* Mock-дані data.json: структура, обов'язкові поля, узгодженість з калькулятором */
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readJson, readText } from './helpers.mjs';

const data = readJson('data.json');
const isText = (v) => typeof v === 'string' && v.trim() !== '';

describe('data.json', () => {
  test('містить масиви bikes і reviews', () => {
    assert.ok(Array.isArray(data.bikes) && data.bikes.length > 0, 'bikes — непорожній масив');
    assert.ok(Array.isArray(data.reviews) && data.reviews.length > 0, 'reviews — непорожній масив');
  });

  test('кожен велосипед має обов\'язкові поля й додатну ціну', () => {
    data.bikes.forEach((bike, i) => {
      assert.ok(isText(bike.id), `bikes[${i}].id`);
      assert.ok(isText(bike.title), `bikes[${i}].title`);
      assert.ok(isText(bike.calculatorName), `bikes[${i}].calculatorName`);
      assert.ok(Number.isFinite(bike.pricePerHour) && bike.pricePerHour > 0, `bikes[${i}].pricePerHour`);
      assert.ok(['bolt', 'city', 'mountain'].includes(bike.icon), `bikes[${i}].icon — відома іконка`);
    });
  });

  test('id велосипедів унікальні', () => {
    const ids = data.bikes.map((b) => b.id);
    assert.equal(new Set(ids).size, ids.length);
  });

  test('ціни в data.json збігаються з тарифами калькулятора в index.html', () => {
    const html = readText('index.html');
    data.bikes.forEach((bike) => {
      const re = new RegExp(`data-name="${bike.calculatorName}" data-rate="(\\d+)"`);
      const match = html.match(re);
      assert.ok(match, `у калькуляторі є тип «${bike.calculatorName}»`);
      assert.equal(Number(match[1]), bike.pricePerHour, `тариф «${bike.calculatorName}» однаковий у калькуляторі й каталозі`);
    });
  });

  test('відгуки: ім\'я, текст, рейтинг 1–5, аватар лише з дозволеного CSP домену', () => {
    data.reviews.forEach((r, i) => {
      assert.ok(isText(r.name), `reviews[${i}].name`);
      assert.ok(isText(r.text), `reviews[${i}].text`);
      assert.ok(Number.isInteger(r.rating) && r.rating >= 1 && r.rating <= 5, `reviews[${i}].rating`);
      if (r.avatar !== undefined) {
        assert.match(r.avatar, /^https:\/\/images\.unsplash\.com\//, `reviews[${i}].avatar`);
      }
    });
  });
});
