/* Спільні допоміжні функції для тестів (Node test runner + jsdom).
   Сторінка завантажується без зовнішніх <script src>: потрібні скрипти виконуємо вручну,
   щоб тести не залежали від мережі, Swiper, Typed.js тощо. */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { JSDOM } from 'jsdom';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

export const readText = (relPath) => readFileSync(join(ROOT, relPath), 'utf8');
export const readJson = (relPath) => JSON.parse(readText(relPath));

/** Головна сторінка в jsdom з виконаними скриптами (за замовчуванням — віджет калькулятора).
 *  Асинхронна: чекає справжню подію DOMContentLoaded від jsdom (а не генерує її вручну),
 *  щоб обробники виконалися рівно один раз — як у браузері. */
export async function loadPage({ page = 'index.html', query = '', scripts = ['js/widget.js'], beforeScripts } = {}) {
  const html = readText(page).replace(/<script\b[^>]*\bsrc=[^>]*><\/script>/g, '');
  const dom = new JSDOM(html, {
    // адреса як на сайті: bikes/index.html → http://localhost/bikes/ (відносні шляхи рахуються від неї)
    url: 'http://localhost/' + page.replace(/index\.html$/, '') + query,
    runScripts: 'outside-only',
    pretendToBeVisual: true
  });
  const w = dom.window;

  // API, яких немає в jsdom
  w.HTMLElement.prototype.scrollIntoView = () => {};
  w.matchMedia = () => ({ matches: false, addEventListener() {}, addListener() {} });

  if (beforeScripts) beforeScripts(w);
  const ready = w.document.readyState === 'loading'
    ? new Promise((resolve) => w.document.addEventListener('DOMContentLoaded', resolve, { once: true }))
    : null;
  scripts.forEach((path) => w.eval(readText(path)));
  if (ready) await ready;
  else w.document.dispatchEvent(new w.Event('DOMContentLoaded'));
  return w;
}

/** Позначити / зняти чекбокс і повідомити про зміну, як це робить браузер. */
export function setChecked(w, id, checked = true) {
  const input = w.document.getElementById(id);
  input.checked = checked;
  input.dispatchEvent(new w.Event('change', { bubbles: true }));
}

/** Текст без нерозривних і звичайних пробілів між розрядами: "1 935 ₴" → "1935₴" */
export const compact = (text) => String(text).replace(/\s/g, '');

/** Дочекатися завершення асинхронних операцій (fetch-моки, await у коді) */
export const flush = () => new Promise((resolve) => setTimeout(resolve, 0));
