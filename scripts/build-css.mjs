// Збирає CSS сайту в ОДИН мініфікований файл на сторінку (Lighthouse: менше блокувальних запитів).
//   css/site.min.css                       = css/style.css + Tailwind (головна; порядок як раніше: власні стилі, потім Tailwind)
//   feedback-form/assets/css/site.min.css  = Tailwind + власні стилі форми (замість cdn.tailwindcss.com)
// Tailwind запускається через CLI (класи береться з content у конфігах), власні стилі мініфікує esbuild.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { transformSync } from 'esbuild';

const require = createRequire(import.meta.url);
const TAILWIND_CLI = require.resolve('tailwindcss/lib/cli.js');

/** Tailwind CLI → рядок CSS (без проміжних файлів) */
function tailwind(config) {
  return execFileSync(process.execPath, [TAILWIND_CLI, '-c', config, '-i', 'css/tailwind.input.css', '--minify'], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'inherit'],
    maxBuffer: 32 * 1024 * 1024
  }).trim();
}

const minifyCss = (file) => transformSync(readFileSync(file, 'utf8'), { loader: 'css', minify: true }).code.trim();

function write(file, parts) {
  const css = parts.join('\n') + '\n';
  writeFileSync(file, css);
  console.log(`${file}  ${(css.length / 1024).toFixed(1)} KB`);
}

write('css/site.min.css', [minifyCss('css/style.css'), tailwind('tailwind.config.js')]);
write('feedback-form/assets/css/site.min.css', [tailwind('tailwind.feedback.config.js'), minifyCss('feedback-form/assets/css/style.css')]);
