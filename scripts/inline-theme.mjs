// Вбудовує мініфікований js/theme.js у <head> сторінок і оновлює його sha256 у CSP (vercel.json).
// Навіщо: скрипт теми має виконатися ДО першого малювання (інакше «спалах» світлої теми), тож він
// блокувальний. Вбудований він не потребує окремого мережевого запиту (Lighthouse: render-blocking).
// CSP лишається суворою: дозволено лише цей конкретний вбудований скрипт — за хешем, без 'unsafe-inline'.
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { transformSync } from 'esbuild';

const PAGES = ['index.html', 'feedback-form/index.html'];
const MARKER = /<script data-inline-theme>[\s\S]*?<\/script>|<script src="(?:\.\.\/)?js\/theme\.min\.js"><\/script>/;

const code = transformSync(readFileSync('js/theme.js', 'utf8'), { loader: 'js', minify: true }).code.trim();
if (code.includes('</script')) throw new Error('theme.js не можна вбудувати: містить </script');
const hash = `'sha256-${createHash('sha256').update(code, 'utf8').digest('base64')}'`;

for (const page of PAGES) {
  const html = readFileSync(page, 'utf8');
  if (!MARKER.test(html)) throw new Error(`${page}: не знайдено місця для скрипта теми`);
  writeFileSync(page, html.replace(MARKER, () => `<script data-inline-theme>${code}</script>`));
}

// CSP: script-src 'self' + хеш вбудованого скрипта теми (старий хеш замінюється)
const vercelRaw = readFileSync('vercel.json', 'utf8');
const eol = vercelRaw.includes('\r\n') ? '\r\n' : '\n';
const vercel = JSON.parse(vercelRaw);
let updated = 0;
for (const rule of vercel.headers) {
  for (const header of rule.headers) {
    if (header.key !== 'Content-Security-Policy') continue;
    header.value = header.value.replace(/script-src ([^;]*)/, (_, sources) => {
      const kept = sources.split(/\s+/).filter((s) => s && !s.startsWith("'sha256-"));
      return `script-src ${[...kept, hash].join(' ')}`;
    });
    updated += 1;
  }
}
if (!updated) throw new Error('vercel.json: не знайдено Content-Security-Policy');
writeFileSync('vercel.json', JSON.stringify(vercel, null, 2).replace(/\n/g, eol) + eol);

console.log(`theme.js вбудовано (${code.length} B) у ${PAGES.length} сторінки; CSP script-src ${hash}`);
