// ЛР12: складає готовий до публікації сайт у папку public/ (її віддає Vercel).
// У public/ потрапляє лише те, що потрібно браузеру — без node_modules, package.json,
// конфігів збірки та вихідних файлів.
import { cpSync, rmSync, mkdirSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join, posix } from 'node:path';
import { PAGES } from './pages.mjs';

const OUT = 'public';
const ITEMS = [
  'index.html',
  'data.json',
  'robots.txt',
  'sitemap.xml',
  'css',
  'js',
  'vendor',
  'assets',
  'bikes',
  'how-it-works',
  'stations',
  'help',
  'feedback-form'
];

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT);

for (const item of ITEMS) {
  if (!existsSync(item)) {
    console.error(`Не знайдено: ${item}`);
    process.exit(1);
  }
  cpSync(item, `${OUT}/${item}`, { recursive: true });
}

// Версіонування CSS/JS: ?v=<хеш вмісту>. vercel.json кешує /css і /js на рік (immutable);
// після зміни файлу змінюється хеш → браузер одразу бере нову версію, а не стару з кешу.
const LOCAL_ASSET = /(\b(?:src|href)=")((?![a-z]+:|\/\/|\/_vercel\/|#)[^"?#]+\.(?:css|js))(")/g;
let versioned = 0;
for (const page of PAGES) {
  const file = join(OUT, page);
  const html = readFileSync(file, 'utf8').replace(LOCAL_ASSET, (match, before, url, after) => {
    const target = url.startsWith('/') ? join(OUT, url) : join(OUT, dirname(page), posix.normalize(url));
    if (!existsSync(target)) {
      console.error(`${page}: не знайдено ${url}`);
      process.exit(1);
    }
    versioned += 1;
    const hash = createHash('sha256').update(readFileSync(target)).digest('hex').slice(0, 10);
    return `${before}${url}?v=${hash}${after}`;
  });
  writeFileSync(file, html);
}
console.log(`Версіоновано CSS/JS-посилань: ${versioned}`);

console.log(`Сайт зібрано в ${OUT}/ (${ITEMS.length} елементів)`);
