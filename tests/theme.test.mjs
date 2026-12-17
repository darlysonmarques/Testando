import assert from 'node:assert/strict';
import fs from 'node:fs';
import { PALETAS, canais, coresComVariaveis } from '../src/theme/paletas.js';
import { DEFAULT_THEME, loadTheme, resolveTheme } from '../src/theme/theme.js';

assert.equal(canais('#09090B'), '9 9 11');
assert.equal(canais('#fff'), '255 255 255');
assert.throws(() => canais('oklch(0 0 0)'));

const fake = { white: '#fff', black: '#000', ...Object.fromEntries(PALETAS.map((p) => [p, { 500: '#10b981' }])) };
assert.equal(coresComVariaveis(fake).emerald[500], 'rgb(var(--c-emerald-500, 16 185 129) / <alpha-value>)');

assert.equal(resolveTheme('inexistente'), DEFAULT_THEME);
assert.equal(resolveTheme(null), DEFAULT_THEME);
assert.equal(loadTheme(), DEFAULT_THEME); // sem localStorage
console.log('theme: ok');

// Contraste dos pares de texto mais usados no tema dourado (WCAG).
const css = fs.readFileSync('src/theme/dourado.css', 'utf8').split('[data-cores')[0];
const cor = (n) => css.match(new RegExp(`--c-${n}: (\\d+) (\\d+) (\\d+);`)).slice(1).map(Number);
const lum = (c) => c.map((v) => v / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  .reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
const contraste = (a, b) => { const [x, y] = [lum(cor(a)), lum(cor(b))].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
for (const [texto, fundo, minimo] of [
  ['zinc-100', 'zinc-950', 4.5], ['zinc-400', 'zinc-900', 4.5], ['zinc-500', 'zinc-900', 3],
  ['zinc-950', 'emerald-500', 4.5], ['emerald-300', 'zinc-900', 4.5]
]) assert.ok(contraste(texto, fundo) >= minimo, `contraste baixo: ${texto} sobre ${fundo} = ${contraste(texto, fundo).toFixed(2)}`);
assert.equal(resolveTheme('dourado'), 'dourado');
console.log('contraste: ok');
