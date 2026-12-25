import assert from 'node:assert/strict';
import { decodeScanline, decodeImageData, isValidBarcode, parseOffProduct, fetchProduct } from '../src/utils/barcode.js';
import { evaluateAdaptiveTdee } from '../src/utils/nutritionInsights.js';
import { buildCrossInsights } from '../src/utils/crossInsights.js';
import { lastNDays } from '../src/utils/history.js';

// Gera as barras de um EAN-13 ou EAN-8
const L = ['0001101', '0011001', '0010011', '0111101', '0100011', '0110001', '0101111', '0111011', '0110111', '0001011'];
const R = L.map((p) => [...p].map((b) => (b === '1' ? '0' : '1')).join(''));
const G = R.map((p) => [...p].reverse().join(''));
const PAR = ['LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG', 'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL'];
const bars = (code) => {
  const half = code.length === 13 ? 6 : 4;
  const left = code.slice(code.length - half * 2, code.length - half);
  const par = code.length === 13 ? PAR[Number(code[0])] : 'LLLL';
  return '101' + [...left].map((d, i) => (par[i] === 'L' ? L : G)[d]).join('') + '01010' + [...code.slice(-half)].map((d) => R[d]).join('') + '101';
};
const line = (code, px = 3) => [...('0'.repeat(12) + bars(code) + '0'.repeat(12))].flatMap((b) => Array(px).fill(b === '1' ? 30 : 220));

for (const code of ['7891000100103', '4006381333931', '0012345678905', '96385074']) {
  assert.ok(isValidBarcode(code), code);
  assert.equal(decodeScanline(line(code)), code);
  assert.equal(decodeScanline(line(code).reverse()), code);
}
assert.equal(isValidBarcode('7891000100104'), false);
assert.equal(decodeScanline(new Array(600).fill(200)), null);
const row = line('7891000100103');
const data = new Uint8ClampedArray(row.length * 80 * 4);
for (let y = 0; y < 80; y += 1) row.forEach((v, x) => data.set([v, v, v, 255], (y * row.length + x) * 4));
assert.equal(decodeImageData({ data, width: row.length, height: 80 }), '7891000100103');

const food = parseOffProduct({ product: { product_name: 'Iogurte', brands: 'Marca', serving_quantity: 170, nutriments: { 'energy-kcal_100g': 61.4, proteins_100g: 3.2 } } }, '96385074');
assert.equal(food.name, 'Iogurte Marca');
assert.equal(food.kcalPer100g, 61);
assert.equal(food.defaultGrams, 170);
assert.equal(parseOffProduct({ product: { nutriments: {} } }, '96385074'), null);
assert.equal((await fetchProduct('96385074', async () => ({ status: 404, ok: false }))).status, 'missing');
assert.equal((await fetchProduct('96385074', async () => { throw new Error('rede'); })).status, 'offline');

const today = '2026-12-25';
const days = lastNDays(29, today).slice(0, 28);
const dayTotals = Object.fromEntries(days.map((k) => [k, { kcal: 2200 }]));
// perde 0,5 kg por semana comendo 2200: gasto de 2750
const weightLog = [0, 7, 14, 21, 27].map((i) => ({ date: days[i], kg: 80 - (i * 0.5) / 7 }));
const t = evaluateAdaptiveTdee({ dayTotals, weightLog, calorieGoal: 2400 }, { todayKey: today });
assert.ok(Math.abs(t.estimatedTdee - 2750) <= 10, String(t.estimatedTdee));
assert.equal(evaluateAdaptiveTdee({ dayTotals, weightLog: weightLog.slice(0, 2) }, { todayKey: today }).status, 'insufficient');

const logs = days.slice(0, 14).map((k, i) => ({ dateKey: k, durationMinutes: i % 2 ? 300 : 480 }));
const workoutLogs = days.slice(0, 14).map((k, i) => ({ dateKey: k, totalVolumeKg: i % 2 ? 800 : 1000 }));
const found = buildCrossInsights({ sleepTracker: { logs }, workoutLogs }, today);
assert.equal(found[0].id, 'sleep-volume');
assert.match(found[0].text, /20% menor/);
assert.equal(buildCrossInsights({}, today).length, 0);
console.log('OK: código de barras, gasto real e ligações entre áreas');
