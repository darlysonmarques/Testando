import assert from 'node:assert/strict';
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
