import assert from 'node:assert/strict';
import { getBmiMacroTargets, resolveMacroTargets, sanitizeMacroOverrides, recommendedWaterForWeight, waterGoalForWeight } from '../src/utils/nutrition.js';
import { applyWeightChange } from '../src/utils/nutritionCalc.js';
import { DEFAULT_STATE } from '../src/data/defaultState.js';

// Proteína: manutenção/bulking iguais ao comportamento anterior; cutting maior
const m = getBmiMacroTargets(70, 22, 2200, 'maintenance');
assert.equal(m.proteinG, 133);
assert.deepEqual(getBmiMacroTargets(70, 22, 2200), m);
assert.equal(getBmiMacroTargets(70, 22, 2200, 'bulking').proteinG, 133);
const c = getBmiMacroTargets(70, 22, 2200, 'cutting');
assert.equal(c.proteinG, 154); // 70 * 2,2
assert.ok(c.proteinG > m.proteinG);
assert.equal(getBmiMacroTargets(70, 22, 2200, 'xyz').proteinG, 133); // fase desconhecida = manutenção

// Overrides: sanitização e retorno ao automático
assert.deepEqual(sanitizeMacroOverrides({ protein: '150', carbs: 'abc', fat: null }), { protein: 150, carbs: null, fat: null });
assert.deepEqual(sanitizeMacroOverrides({ protein: 5, carbs: 5000, fat: 0 }), { protein: null, carbs: null, fat: null });
assert.deepEqual(sanitizeMacroOverrides(undefined), { protein: null, carbs: null, fat: null });
let st = { ...DEFAULT_STATE, profile: { ...DEFAULT_STATE.profile, weight: 70 }, caloriePhase: 'cutting' };
let r = resolveMacroTargets(st, 22, 2200);
assert.equal(r.proteinG, 154);
st = { ...st, macroTargetOverrides: { protein: 180, carbs: null, fat: null } };
r = resolveMacroTargets(st, 22, 2200);
assert.equal(r.proteinG, 180);
assert.equal(r.carbsG, r.auto.carbsG);
assert.equal(r.overridden.protein, true);
r = resolveMacroTargets({ ...st, macroTargetOverrides: { protein: null, carbs: null, fat: null } }, 22, 2200);
assert.equal(r.proteinG, 154);

// Água: fórmula única de 35 ml/kg
assert.equal(recommendedWaterForWeight(70), 2450);
assert.equal(recommendedWaterForWeight(0), 2450);
assert.equal(waterGoalForWeight(2450, 70, 80), 2800); // meta acompanhava o recomendado
assert.equal(waterGoalForWeight(3000, 70, 80), 3000); // meta personalizada fica

// Troca de peso: perfil, água, calorias e lembrete
const base = { ...DEFAULT_STATE, profile: { ...DEFAULT_STATE.profile, weight: 70 }, waterGoal: 2450, weightReminder7d: { enabled: true } };
const next = applyWeightChange(base, 75, 1000);
assert.equal(next.profile.weight, 75);
assert.equal(next.waterGoal, 2625);
assert.equal(next.weightReminder7d.lastUpdatedAt, 1000);
assert.equal(next.weightReminder7d.nextReminderAt, 1000 + 7 * 86400000);
assert.equal(applyWeightChange({ ...base, weightReminder7d: { enabled: false } }, 75, 1000).weightReminder7d.nextReminderAt, null);

console.log('macros-weight: ok');
