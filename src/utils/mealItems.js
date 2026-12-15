import { COMMON_FOODS_100G } from '../data/constants.js';
import { randSuffix } from '../ids.js';
import { estimateMacrosForEntry } from './nutrition.js';

export const MAX_MEAL_ITEMS = 20;
export const MAX_ITEM_GRAMS = 3000;

const r1 = (n) => Math.round((Number(n) || 0) * 10) / 10;
const finiteOrNull = (v) => (v !== null && v !== undefined && v !== '' && Number.isFinite(Number(v)) ? Number(v) : null);

/** Cria um item de refeição (alimento + gramas) a partir de um alimento do banco por 100g. */
export const foodToMealItem = (food, grams, forcedId) => ({
  id: forcedId || 'mi-' + Date.now().toString(36) + randSuffix(4),
  foodId: food?.id || null,
  name: String(food?.name || 'Alimento'),
  grams: Math.max(1, Math.round(Number(grams) || Number(food?.defaultGrams) || 100)),
  kcalPer100g: Number(food?.kcalPer100g) || 0,
  protein100: finiteOrNull(food?.protein100),
  carbs100: finiteOrNull(food?.carbs100),
  fat100: finiteOrNull(food?.fat100)
});

/** Item livre, sem vínculo com o banco (nome, gramas e kcal/100g editáveis). */
export const blankMealItem = () => ({
  id: 'mi-' + Date.now().toString(36) + randSuffix(4),
  foodId: null,
  name: '',
  grams: 100,
  kcalPer100g: 100,
  protein100: null,
  carbs100: null,
  fat100: null
});

export const itemKcal = (item) => ((Number(item?.grams) || 0) / 100) * (Number(item?.kcalPer100g) || 0);

/** Soma kcal e macros dos itens. Itens sem macros conhecidos usam a estimativa genérica do app. */
export const sumMealItems = (items) => {
  const list = Array.isArray(items) ? items : [];
  let kcal = 0;
  let protein = 0;
  let carbs = 0;
  let fat = 0;
  for (const it of list) {
    const k = itemKcal(it);
    kcal += k;
    const g = (Number(it?.grams) || 0) / 100;
    if (it?.protein100 !== null && it?.protein100 !== undefined && Number.isFinite(Number(it.protein100))) {
      protein += g * Number(it.protein100);
      carbs += g * (Number(it.carbs100) || 0);
      fat += g * (Number(it.fat100) || 0);
    } else if (k > 0) {
      const est = estimateMacrosForEntry({ name: it?.name || '', kcal: k, icon: 'meal' });
      protein += est.protein;
      carbs += est.carbs;
      fat += est.fat;
    }
  }
  return { kcal: Math.round(kcal), protein: r1(protein), carbs: r1(carbs), fat: r1(fat) };
};

/**
 * Valores efetivos de uma refeição rápida.
 * Com itens: kcal vem da soma, salvo se o usuário personalizou (manualKcal); nesse caso os macros
 * são escalados proporcionalmente ao valor personalizado.
 * Sem itens (presets antigos): usa kcal salva e estima macros.
 */
export const getPresetNutrition = (preset) => {
  const items = Array.isArray(preset?.items) ? preset.items : [];
  if (items.length > 0) {
    const s = sumMealItems(items);
    const kcal = preset.manualKcal ? Math.round(Number(preset.kcal) || 0) : s.kcal;
    const scale = s.kcal > 0 ? kcal / s.kcal : 1;
    return { kcal, protein: r1(s.protein * scale), carbs: r1(s.carbs * scale), fat: r1(s.fat * scale) };
  }
  const kcal = Math.round(Number(preset?.kcal) || 0);
  if (
    Number.isFinite(Number(preset?.protein)) &&
    Number.isFinite(Number(preset?.carbs)) &&
    Number.isFinite(Number(preset?.fat)) &&
    preset?.protein !== undefined
  ) {
    return { kcal, protein: Number(preset.protein), carbs: Number(preset.carbs), fat: Number(preset.fat) };
  }
  const est = estimateMacrosForEntry({ name: preset?.name || '', kcal, icon: preset?.icon || 'meal' });
  return { kcal, ...est };
};

/** Procura um alimento pelo nome (alimentos do usuário primeiro, depois o banco comum). */
export const findFoodByName = (name, customFoods = []) => {
  const n = String(name || '').trim().toLowerCase();
  if (!n) return null;
  const all = [...(Array.isArray(customFoods) ? customFoods : []), ...COMMON_FOODS_100G];
  return all.find((f) => String(f.name).toLowerCase() === n) || null;
};
