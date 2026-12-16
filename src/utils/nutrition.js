import { clampCalorieGoal, clampWaterGoal, normalizeProfileGender } from './dates.js';
import { CARDIO_FREQUENCY_OPTIONS, COMMON_FOODS_100G, METABOLISM_RATE_OPTIONS, WORKOUT_FREQUENCY_OPTIONS } from '../data/constants.js';

// Calcula TMB (Mifflin-St Jeor) + frequência de treino + cárdio + ritmo metabólico
export const computeCalculatedPhaseTargets = ({
  weightKg = 68,
  heightCm = 171,
  age = 21,
  gender = 'male',
  workoutFreq = 'moderate',
  cardioFreq = 'none',
  metabolismRate = 'normal'
}) => {
  const w = Number(weightKg) || 68;
  const h = Number(heightCm) || 171;
  const a = Number(age) || 21;
  const sexOffset = normalizeProfileGender(gender) === 'female' ? -161 : 5;

  const bmr = 10 * w + 6.25 * h - 5 * a + sexOffset;
  const workoutOpt =
    WORKOUT_FREQUENCY_OPTIONS.find((o) => o.id === workoutFreq) || WORKOUT_FREQUENCY_OPTIONS[1];
  const cardioOpt =
    CARDIO_FREQUENCY_OPTIONS.find((o) => o.id === cardioFreq) || CARDIO_FREQUENCY_OPTIONS[0];
  const metabOpt =
    METABOLISM_RATE_OPTIONS.find((o) => o.id === metabolismRate) || METABOLISM_RATE_OPTIONS[1];

  const rawMaintenance = (bmr * workoutOpt.multiplier + cardioOpt.extraKcal) * metabOpt.factor;
  const round10 = (v) => clampCalorieGoal(Math.round(v / 10) * 10);
  const maintenance = round10(rawMaintenance);

  return {
    cutting: round10(maintenance * 0.86),
    maintenance,
    bulking: round10(maintenance * 1.12)
  };
};

export const getBmiMacroTargets = (weightKg, bmiVal, calorieGoal) => {
  const w = Math.max(40, Math.min(220, parseFloat(weightKg) || 69));
  const bmiNum = parseFloat(bmiVal) || 22.5;
  const kcal = Math.max(1200, Math.round(Number(calorieGoal) || 2500));

  const proteinPerKg = bmiNum < 18.5 ? 1.85 : bmiNum >= 25.0 ? 1.65 : 1.9;
  const rawProteinG = Math.round(w * proteinPerKg);
  const maxProteinG = Math.round((kcal * 0.28) / 4);
  const proteinG = Math.max(85, Math.min(rawProteinG, maxProteinG));

  const fatPct = bmiNum >= 25.0 ? 0.25 : 0.22;
  const fatG = Math.max(40, Math.round((kcal * fatPct) / 9));

  const remainingKcal = Math.max(200, kcal - proteinG * 4 - fatG * 9);
  const carbsG = Math.max(80, Math.round(remainingKcal / 4));

  return {
    proteinG,
    carbsG,
    fatG
  };
};

export const estimateMacrosForEntry = ({ name = '', kcal = 0, icon = 'meal' }) => {
  const k = Math.max(0, Number(kcal) || 0);
  if (k <= 0) return { protein: 0, carbs: 0, fat: 0 };
  const lower = String(name || '').toLowerCase();

  const matchedFood = COMMON_FOODS_100G.find((f) => {
    const fn = f.name.toLowerCase();
    return lower.startsWith(fn) || fn.startsWith(lower.split('(')[0].trim());
  });
  if (matchedFood && matchedFood.kcalPer100g > 0) {
    const ratio = k / matchedFood.kcalPer100g;
    return {
      protein: Math.round((matchedFood.protein100 || 0) * ratio * 10) / 10,
      carbs: Math.round((matchedFood.carbs100 || 0) * ratio * 10) / 10,
      fat: Math.round((matchedFood.fat100 || 0) * ratio * 10) / 10
    };
  }

  const split =
    icon === 'protein'
      ? { p: 0.48, c: 0.14, f: 0.38 }
      : icon === 'fruit'
        ? { p: 0.06, c: 0.86, f: 0.08 }
        : icon === 'snack'
          ? { p: 0.16, c: 0.58, f: 0.26 }
          : { p: 0.26, c: 0.50, f: 0.24 };

  return {
    protein: Math.round(((k * split.p) / 4) * 10) / 10,
    carbs: Math.round(((k * split.c) / 4) * 10) / 10,
    fat: Math.round(((k * split.f) / 9) * 10) / 10
  };
};

export const estimateDrinkMetrics = ({ name = '', amountMl = 0, icon = 'water', sugarG, liquidKcal, caffeineMg }) => {
  const ml = Math.max(0, Number(amountMl) || 0);
  if (
    Number.isFinite(Number(sugarG)) &&
    Number.isFinite(Number(liquidKcal)) &&
    Number.isFinite(Number(caffeineMg))
  ) {
    return {
      sugarG: Math.max(0, Number(sugarG)),
      liquidKcal: Math.max(0, Number(liquidKcal)),
      caffeineMg: Math.max(0, Number(caffeineMg))
    };
  }

  // Ícones novos têm valores médios por 100 ml (açúcar g, kcal, cafeína mg).
  const perIcon = {
    tea: [0, 1, 20],
    juice: [9.5, 46, 0],
    grape: [14, 60, 0],
    milk: [4.8, 46, 0],
    smoothie: [9.5, 60, 0],
    energy: [11, 45, 32],
    sports: [6, 24, 0],
    coconut: [2.6, 19, 0],
    shake: [4, 60, 0]
  }[icon];
  if (perIcon) {
    return {
      sugarG: Math.round((ml / 100) * perIcon[0] * 10) / 10,
      liquidKcal: Math.round((ml / 100) * perIcon[1]),
      caffeineMg: Math.round((ml / 100) * perIcon[2])
    };
  }

  const lower = String(name || '').toLowerCase();
  if (icon === 'water' || lower.includes('água') || lower.includes('agua')) {
    return { sugarG: 0, liquidKcal: 0, caffeineMg: 0 };
  }
  if (icon === 'coffee' || lower.includes('café') || lower.includes('cafe') || lower.includes('expresso')) {
    return {
      sugarG: lower.includes('adoç') || lower.includes('leite') ? Math.round((ml / 100) * 4 * 10) / 10 : 0,
      liquidKcal: lower.includes('leite') ? Math.round((ml / 100) * 35) : Math.round((ml / 100) * 2),
      caffeineMg: Math.round((ml / 100) * 55)
    };
  }
  if (lower.includes('energético') || lower.includes('energetico') || lower.includes('pré-treino') || lower.includes('pre-treino')) {
    return {
      sugarG: lower.includes('zero') ? 0 : Math.round((ml / 100) * 11 * 10) / 10,
      liquidKcal: lower.includes('zero') ? 4 : Math.round((ml / 100) * 45),
      caffeineMg: Math.round((ml / 100) * 32)
    };
  }
  if (icon === 'soda' || lower.includes('refrigerante') || lower.includes('cola')) {
    const isZero = lower.includes('zero') || lower.includes('diet');
    const isCola = lower.includes('cola') || lower.includes('coca') || lower.includes('pepsi');
    return {
      sugarG: isZero ? 0 : Math.round((ml / 100) * 10.6 * 10) / 10,
      liquidKcal: isZero ? 0 : Math.round((ml / 100) * 42),
      caffeineMg: isCola ? Math.round((ml / 100) * 10) : 0
    };
  }
  if (icon === 'juice' || lower.includes('suco') || lower.includes('vitamina') || lower.includes('leite') || lower.includes('iogurte')) {
    return {
      sugarG: Math.round((ml / 100) * 9.5 * 10) / 10,
      liquidKcal: Math.round((ml / 100) * 46),
      caffeineMg: 0
    };
  }
  if (lower.includes('chá') || lower.includes('cha') || lower.includes('mate') || lower.includes('verde')) {
    return {
      sugarG: 0,
      liquidKcal: 2,
      caffeineMg: Math.round((ml / 100) * 20)
    };
  }
  return { sugarG: 0, liquidKcal: 0, caffeineMg: 0 };
};

export const getBmiCalorieGuidance = (bmiVal, currentGoal, phaseTargets) => {
  const bmiNum = parseFloat(bmiVal) || 22;
  const maintKcal = phaseTargets.maintenance || 2500;

  let suggestedPhaseId = 'maintenance';
  let suggestedLabel = 'manutenção';
  let reason = 'IMC na faixa média ideal: manutenção ou ajuste conforme seu objetivo.';

  if (bmiNum < 18.5) {
    suggestedPhaseId = 'bulking';
    suggestedLabel = 'bulking';
    reason = 'IMC abaixo de 18,5 sugere superávit calórico médio para ganho de peso.';
  } else if (bmiNum >= 25.0) {
    suggestedPhaseId = 'cutting';
    suggestedLabel = 'cutting';
    reason = 'IMC a partir de 25,0 sugere déficit calórico médio para redução de gordura.';
  }

  let currentGoalClassification = 'manutenção';
  if (currentGoal >= Math.round(maintKcal * 1.07)) {
    currentGoalClassification = 'bulking';
  } else if (currentGoal <= Math.round(maintKcal * 0.92)) {
    currentGoalClassification = 'cutting';
  }

  return {
    suggestedPhaseId,
    suggestedLabel,
    reason,
    currentGoalClassification
  };
};

// Meta de água (35 ml/kg): acompanha o peso só se ainda estiver no valor recomendado.
export const waterGoalForWeight = (goal, prevWeight, nextWeight) => {
  const recommended = (kg) => clampWaterGoal(Math.round((Number(kg) || 70) * 35));
  return Number(goal) === recommended(prevWeight) ? recommended(nextWeight) : goal;
};
