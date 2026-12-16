import assert from 'node:assert/strict';
import { computeActiveBurnBonus, getDailyCalorieGoal, cardioKcalAlreadyInGoal } from '../src/utils/activeBurn.js';
import { buildTrendSeries } from '../src/utils/history.js';

const DAY = '2026-12-14';
const base = {
  calorieGoal: 2000,
  caloriePhase: 'maintenance',
  cardioFreq: 'moderate', // 240 kcal/dia embutidos na meta
  metabolismRate: 'normal',
  customPhaseOverrides: { cutting: false, maintenance: false, bulking: false },
  adjustCalorieWithActiveBurn: true,
  steps: 0,
  lastStepDate: '',
  stepsHistory: {},
  cardioLogs: []
};

// 1) sem cárdio nem passos extras: meta = base
assert.equal(getDailyCalorieGoal(base, DAY).goal, 2000);

// 2) cárdio de 400 kcal com 240 já na meta: só 160 entram
let st = { ...base, cardioLogs: [{ dateKey: DAY, kcal: 400 }] };
assert.equal(cardioKcalAlreadyInGoal(st), 240);
assert.equal(computeActiveBurnBonus(st, DAY).cardioCredit, 160);
assert.equal(getDailyCalorieGoal(st, DAY).goal, 2160);

// 3) cárdio menor que o embutido não reduz a meta
st = { ...base, cardioLogs: [{ dateKey: DAY, kcal: 100 }] };
assert.equal(getDailyCalorieGoal(st, DAY).goal, 2000);

// 4) meta digitada à mão: nada embutido, cárdio entra inteiro
st = { ...base, customPhaseOverrides: { ...base.customPhaseOverrides, maintenance: true }, cardioLogs: [{ dateKey: DAY, kcal: 400 }] };
assert.equal(computeActiveBurnBonus(st, DAY).cardioCredit, 400);

// 5) fase cutting: o embutido também é multiplicado (240 * 0,86 = 206)
st = { ...base, caloriePhase: 'cutting', cardioLogs: [{ dateKey: DAY, kcal: 400 }] };
assert.equal(cardioKcalAlreadyInGoal(st), 206);

// 6) passos: só o que passa de 5000; passos da sessão de cárdio ao vivo não contam
st = { ...base, stepsHistory: { [DAY]: 9000 }, cardioLogs: [{ dateKey: DAY, kcal: 0, ignoredSteps: 2000 }] };
let b = computeActiveBurnBonus(st, DAY);
assert.equal(b.extraSteps, 2000); // 9000 - 2000 - 5000
assert.equal(b.stepsKcal, Math.round(2000 * 0.038));

// 7) hoje usa o contador ao vivo se estiver à frente do histórico
st = { ...base, steps: 7000, lastStepDate: DAY, stepsHistory: { [DAY]: 6000 } };
assert.equal(computeActiveBurnBonus(st, DAY).extraSteps, 2000);

// 8) ajuste desligado: meta = base
st = { ...base, adjustCalorieWithActiveBurn: false, cardioLogs: [{ dateKey: DAY, kcal: 900 }], stepsHistory: { [DAY]: 20000 } };
assert.equal(getDailyCalorieGoal(st, DAY).goal, 2000);

// 9) histórico e anel concordam: 2.200 kcal num dia de meta 2.160 está "perto"; com a meta base (2.000) seria 10% acima
st = {
  ...base,
  dayTotals: { [DAY]: { kcal: 2350 } },
  cardioLogs: [{ dateKey: DAY, kcal: 400 }]
};
let series = buildTrendSeries('kcal', st, 7, DAY);
assert.equal(series.hitDays, 1); // 2350 <= 2160 * 1.1 (2376)
series = buildTrendSeries('kcal', { ...st, adjustCalorieWithActiveBurn: false }, 7, DAY);
assert.equal(series.hitDays, 0); // 2350 > 2000 * 1.1
assert.equal(series.goal, 2000);

console.log('active-burn: ok');
