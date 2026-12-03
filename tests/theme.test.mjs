/* Світла/темна тема (js/theme.js): системна тема, збереження вибору в localStorage */
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { readText } from './helpers.mjs';

function page({ stored, systemDark }) {
  const dom = new JSDOM(
    '<!DOCTYPE html><html><head><meta name="theme-color" content="#F3FBF3"></head>' +
    '<body><button data-theme-toggle role="switch" aria-checked="false"></button></body></html>',
    { url: 'http://localhost/', runScripts: 'outside-only' }
  );
  const w = dom.window;
  if (stored !== undefined) w.localStorage.setItem('bikedash-theme', stored);
  w.matchMedia = () => ({ matches: systemDark, addEventListener() {} });
  w.eval(readText('js/theme.js'));
  w.document.dispatchEvent(new w.Event('DOMContentLoaded'));
  const root = w.document.documentElement;
  const toggle = w.document.querySelector('[data-theme-toggle]');
  return { w, root, toggle, isDark: () => root.classList.contains('dark') };
}

describe('перемикач теми', () => {
  test('перший візит: тема як у системі (світла)', () => {
    const { isDark, toggle } = page({ systemDark: false });
    assert.equal(isDark(), false);
    assert.equal(toggle.getAttribute('aria-checked'), 'false');
  });

  test('перший візит: тема як у системі (темна)', () => {
    const { isDark, toggle } = page({ systemDark: true });
    assert.equal(isDark(), true);
    assert.equal(toggle.getAttribute('aria-checked'), 'true');
  });

  test('збережений вибір має пріоритет над системою', () => {
    assert.equal(page({ stored: 'light', systemDark: true }).isDark(), false);
    assert.equal(page({ stored: 'dark', systemDark: false }).isDark(), true);
  });

  test('сміттєве значення в localStorage ігнорується', () => {
    assert.equal(page({ stored: 'purple', systemDark: false }).isDark(), false);
  });

  test('клік перемикає тему, зберігає її та оновлює theme-color', () => {
    const { w, toggle, isDark } = page({ systemDark: false });
    toggle.click();
    assert.equal(isDark(), true);
    assert.equal(w.localStorage.getItem('bikedash-theme'), 'dark');
    assert.equal(toggle.getAttribute('aria-checked'), 'true');
    assert.equal(w.document.querySelector('meta[name="theme-color"]').content, '#0F1210');

    toggle.click();
    assert.equal(isDark(), false);
    assert.equal(w.localStorage.getItem('bikedash-theme'), 'light');
  });
});
