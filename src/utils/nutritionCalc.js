import { computeCalculatedPhaseTargets, waterGoalForWeight } from '../utils/nutrition.js';
import { clampRange } from '../utils/dates.js';
import { MAX_MEAL_KCAL, MIN_MEAL_KCAL } from '../data/constants.js';

export const recalcAutomaticPhaseTargets = (prevState, nextParams = {}) => {
  const w = nextParams.weight ?? prevState.profile.weight;
  const h = nextParams.height ?? prevState.profile.height;
  const a = nextParams.age ?? prevState.profile.age;
  const g = nextParams.gender ?? prevState.profile.gender ?? 'male';
  const wf = nextParams.workoutFreq ?? prevState.workoutFreq;
  const cf = nextParams.cardioFreq ?? prevState.cardioFreq;
  const mr = nextParams.metabolismRate ?? prevState.metabolismRate;

  const auto = computeCalculatedPhaseTargets({
    weightKg: w,
    heightCm: h,
    age: a,
    gender: g,
    workoutFreq: wf,
    cardioFreq: cf,
    metabolismRate: mr
  });

  const ov = prevState.customPhaseOverrides || {};
  return {
    cutting: ov.cutting ? prevState.phaseCalorieTargets.cutting : auto.cutting,
    maintenance: ov.maintenance ? prevState.phaseCalorieTargets.maintenance : auto.maintenance,
    bulking: ov.bulking ? prevState.phaseCalorieTargets.bulking : auto.bulking
  };
};

export const getFastingMealContext = (jfObj, nowMs = Date.now()) => {
  const jf = jfObj || {};
  const isFastingActive = Boolean(jf.isFasting && jf.startedAt && jf.targetEndAt);
  const targetEndAt = Number(jf.targetEndAt) || 0;
  const startedAt = Number(jf.startedAt) || 0;

  if (isFastingActive) {
    const remMs = Math.max(0, targetEndAt - nowMs);
    const elMs = Math.max(0, nowMs - startedAt);
    if (remMs > 0) {
      return {
        status: 'fasting',
        elapsedMs: elMs,
        remainingMs: remMs
      };
    }
    return {
      status: 'goal_reached',
      elapsedMs: elMs,
      remainingMs: 0
    };
  }

  if (jf.enabled && jf.autoEnabled && jf.autoStartTime && jf.autoEndTime) {
    const [sh, sm] = String(jf.autoStartTime).split(':').map(Number);
    const [eh, em] = String(jf.autoEndTime).split(':').map(Number);
    if (Number.isFinite(sh) && Number.isFinite(sm) && Number.isFinite(eh) && Number.isFinite(em)) {
      const d = new Date(nowMs);
      const nowMin = d.getHours() * 60 + d.getMinutes();
      const startMin = sh * 60 + sm;
      const endMin = eh * 60 + em;
      const activeDays = Array.isArray(jf.autoDays) ? jf.autoDays : [1, 2, 3, 4, 5, 6, 0];
      const todayDay = d.getDay();
      const yestDay = (todayDay + 6) % 7;

      let inScheduledFast = false;
      if (startMin === endMin) {
        inScheduledFast = false;
      } else if (startMin < endMin) {
        inScheduledFast = activeDays.includes(todayDay) && nowMin >= startMin && nowMin < endMin;
      } else {
        inScheduledFast =
          (activeDays.includes(todayDay) && nowMin >= startMin) ||
          (activeDays.includes(yestDay) && nowMin < endMin);
      }

      if (inScheduledFast) {
        let remMin = endMin - nowMin;
        if (remMin <= 0) remMin += 24 * 60;
        return {
          status: 'outside_window',
          elapsedMs: 0,
          remainingMs: remMin * 60000
        };
      }

      return {
        status: 'eating_window',
        elapsedMs: 0,
        remainingMs: 0
      };
    }
  }

  if (jf.enabled) {
    return {
      status: 'eating_window',
      elapsedMs: 0,
      remainingMs: 0
    };
  }

  return {
    status: 'none',
    elapsedMs: 0,
    remainingMs: 0
  };
};

export const calcKcalFromGrams = (gramsRaw, kcal100Raw) => {
  const g = parseFloat(String(gramsRaw ?? '').replace(',', '.'));
  const k100 = parseFloat(String(kcal100Raw ?? '').replace(',', '.'));
  if (!Number.isFinite(g) || g <= 0 || !Number.isFinite(k100) || k100 <= 0) return 0;
  return clampRange(Math.round((g / 100) * k100), MIN_MEAL_KCAL, MAX_MEAL_KCAL, MIN_MEAL_KCAL);
};

export const getBmiLabel = (val) => {
  const n = parseFloat(val);
  if (n < 18.5) return { text: 'Abaixo do peso', color: 'text-sky-400' };
  if (n < 25) return { text: 'Peso ideal', color: 'text-emerald-400' };
  if (n < 30) return { text: 'Sobrepeso', color: 'text-amber-400' };
  return { text: 'Obesidade', color: 'text-rose-400' };
};

export const ringRadius = 86;

// Troca de peso (campo, botões +/− ou onboarding de peso): atualiza perfil, meta de água,
// metas de calorias automáticas e o lembrete semanal de peso. Um único lugar para as três telas.
export const applyWeightChange = (prev, nextWeightKg, nowMs = Date.now()) => {
  const nextTargets = recalcAutomaticPhaseTargets(prev, { weight: nextWeightKg });
  const activePhase = prev.caloriePhase || 'maintenance';
  const wrCur = prev.weightReminder7d || { enabled: false };
  return {
    ...prev,
    profile: { ...prev.profile, weight: nextWeightKg, weightUserSet: true },
    waterGoal: waterGoalForWeight(prev.waterGoal, prev.profile.weight, nextWeightKg),
    phaseCalorieTargets: nextTargets,
    calorieGoal: nextTargets[activePhase],
    weightReminder7d: {
      ...wrCur,
      lastUpdatedAt: nowMs,
      nextReminderAt: wrCur.enabled ? nowMs + 7 * 86400000 : null
    }
  };
};
