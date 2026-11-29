// ЛР12: складає готовий до публікації сайт у папку public/ (її віддає Vercel).
// У public/ потрапляє лише те, що потрібно браузеру — без node_modules, package.json,
// конфігів збірки та вихідних файлів.
import { cpSync, rmSync, mkdirSync, existsSync } from 'node:fs';

const OUT = 'public';
const ITEMS = [
  'index.html',
  'robots.txt',
  'sitemap.xml',
  'css',
  'js',
  'vendor',
  'assets',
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

console.log(`Сайт зібрано в ${OUT}/ (${ITEMS.length} елементів)`);
