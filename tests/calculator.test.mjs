/* Калькулятор оренди (js/widget.js): чиста формула розрахунку і поведінка форми */
import { test, describe, before } from 'node:test';
import assert from 'node:assert/strict';
import { loadPage, setChecked, compact } from './helpers.mjs';

const helmet = { key: 'helmet', price: 20, checked: true };
const insurance = { key: 'insurance', price: 40, checked: true };
const seat = { key: 'seat', price: 50, checked: false };

describe('calculate(): формула вартості', () => {
  let calc;
  before(async () => { calc = (await loadPage()).BikeDashCalculator; });

  test('E-Bike, 2 год, шолом + страховка, 1 байк → 230 ₴', () => {
    const r = calc.calculate({ rate: 85, hours: 2, count: 1, equipment: [helmet, seat, insurance], routePrice: 0 });
    assert.equal(r.total, 230);
    assert.equal(r.hasDiscount, false);
  });

  test('E-Bike, 4 год, шолом + страховка, 5 байків, за місто → 1935 ₴ зі знижкою 10%', () => {
    const r = calc.calculate({ rate: 85, hours: 4, count: 5, equipment: [helmet, insurance], routePrice: 150 });
    assert.equal(r.subtotal, 2150);
    assert.equal(r.hasDiscount, true);
    assert.equal(r.total, 1935);
    assert.equal(r.discount, 215);
  });

  test('знижка діє лише від 5 велосипедів', () => {
    const r = calc.calculate({ rate: 45, hours: 1, count: 4, equipment: [], routePrice: 0 });
    assert.equal(r.hasDiscount, false);
    assert.equal(r.total, 180);
  });

  test('некоректні вхідні дані не дають NaN чи мінус', () => {
    const r = calc.calculate({ rate: NaN, hours: 2, count: 1, equipment: [], routePrice: 0 });
    assert.equal(r.total, 0);
  });
});

describe('допоміжні функції', () => {
  let calc;
  before(async () => { calc = (await loadPage()).BikeDashCalculator; });

  test('pluralHours: година / години / годин', () => {
    assert.equal(calc.pluralHours(1), 'година');
    assert.equal(calc.pluralHours(2), 'години');
    assert.equal(calc.pluralHours(5), 'годин');
    assert.equal(calc.pluralHours(11), 'годин');
    assert.equal(calc.pluralHours(12), 'годин');
    assert.equal(calc.pluralHours(21), 'година');
    assert.equal(calc.pluralHours(22), 'години');
  });

  test('formatMoney: розряди, валюта, захист від NaN', () => {
    assert.equal(compact(calc.formatMoney(1935)), '1935₴');
    assert.equal(compact(calc.formatMoney(NaN)), '0₴');
    assert.equal(compact(calc.formatMoney(-5)), '0₴');
  });
});

describe('форма калькулятора', () => {
  test('за замовчуванням тип велосипеда й хаб не обрані, сума 0 ₴', async () => {
    const w = await loadPage();
    assert.equal(w.document.querySelectorAll('input[name="bike-type"]:checked').length, 0);
    assert.equal(w.document.querySelectorAll('input[name="hub"]:checked').length, 0);
    assert.equal(compact(w.document.getElementById('summary-total').textContent), '0₴');
  });

  test('вибір типу рахує суму; галочку можна зняти; обирається лише один тип', async () => {
    const w = await loadPage();
    const $ = (id) => w.document.getElementById(id);
    setChecked(w, 'bike-ebike');
    assert.equal(compact($('summary-total').textContent), '230₴');

    setChecked(w, 'bike-city');
    assert.equal($('bike-ebike').checked, false, 'попередній тип має зніматися');

    setChecked(w, 'bike-city', false);
    assert.equal(compact($('summary-total').textContent), '0₴');
  });

  test('бронювання без типу й хабу блокується з двома помилками', async () => {
    const w = await loadPage();
    assert.equal(w.BikeDashCalculator.validateForBooking(), false);
    const errors = w.document.getElementById('calc-errors-list').textContent;
    assert.match(errors, /Оберіть тип велосипеда/);
    assert.match(errors, /Оберіть хаб/);
  });

  test('коректні дані дозволяють бронювання і передають хаб у форму', async () => {
    const w = await loadPage();
    setChecked(w, 'bike-ebike');
    setChecked(w, 'hub-2');
    assert.equal(w.BikeDashCalculator.validateForBooking(), true);
    assert.equal(w.document.getElementById('booking-station').textContent, 'Оперний театр (Хаб #2)');
  });

  test('помилка, якщо на хабі немає потрібного типу велосипеда', async () => {
    const w = await loadPage();
    setChecked(w, 'bike-mtb');
    setChecked(w, 'hub-1'); // на Хабі #1 немає Trail MTB
    assert.equal(w.BikeDashCalculator.validateForBooking(), false);
    assert.match(w.document.getElementById('hub-error').textContent, /немає вільних Trail MTB/);
  });

  test('кількість: значення поза межами дає помилку, після зміни — виправляється', async () => {
    const w = await loadPage();
    const count = w.document.getElementById('bikes-count');

    count.value = '15';
    count.dispatchEvent(new w.Event('input'));
    assert.equal(count.getAttribute('aria-invalid'), 'true');

    count.dispatchEvent(new w.Event('change'));
    assert.equal(count.value, '10', 'значення поза межами затискається до максимуму');
    assert.equal(count.getAttribute('aria-invalid'), 'false');
  });
});
