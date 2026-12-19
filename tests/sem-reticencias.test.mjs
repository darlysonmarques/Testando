// Garante que nomes e textos não sejam cortados com reticências (...).
// Use a classe `apx-wrap` (src/index.css) no lugar de `truncate`: o texto quebra linha em vez de sumir.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const ROOT = new URL('../src', import.meta.url).pathname;
// Prévias de texto longo livre (corpo de nota, descrição, trecho de busca) podem manter o corte em linhas.
// Se precisar de mais uma, aumente o limite de propósito.
const MAX_LINE_CLAMP = 5;

const walk = (dir) =>
  readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? walk(p) : /\.(jsx?|css)$/.test(name) ? [p] : [];
  });

const rules = [
  { re: /(^|[\s"'`])truncate([\s"'`]|$)/, msg: 'classe `truncate` corta com reticências: use `apx-wrap`' },
  { re: /text-ellipsis|textOverflow\s*:\s*['"]ellipsis/, msg: 'text-overflow: ellipsis: use `apx-wrap`' },
  { re: /\.slice\([^)]*\)\s*\+\s*['"`](…|\.\.\.)['"`]/, msg: 'texto cortado com slice + reticências: mostre o texto inteiro' }
];

const problems = [];
let clampCount = 0;
for (const file of walk(ROOT)) {
  if (file.endsWith('index.css')) continue;
  const lines = readFileSync(file, 'utf8').split('\n');
  lines.forEach((line, i) => {
    for (const r of rules) {
      if (r.re.test(line)) problems.push(`${relative(ROOT, file)}:${i + 1}  ${r.msg}`);
    }
    if (/line-clamp-\d/.test(line)) clampCount += 1;
  });
}
if (clampCount > MAX_LINE_CLAMP) {
  problems.push(`line-clamp: ${clampCount} usos (limite ${MAX_LINE_CLAMP}). Nomes e títulos devem quebrar linha, sem corte.`);
}
const css = readFileSync(join(ROOT, 'index.css'), 'utf8');
if (!/\.apx-wrap\s*\{/.test(css)) problems.push('index.css: classe .apx-wrap não encontrada');

if (problems.length > 0) {
  console.error('FALHOU: textos cortados com reticências\n' + problems.join('\n'));
  process.exit(1);
}
console.log('OK: nenhum texto cortado com reticências (line-clamp: ' + clampCount + '/' + MAX_LINE_CLAMP + ')');
