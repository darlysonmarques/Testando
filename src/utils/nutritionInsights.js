import { getTodayKey } from './dates.js';

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const toDateKey = (raw) => {
  if (typeof raw === 'string' && DATE_RE.test(raw)) return raw;
  if (typeof raw === 'number' && Number.isFinite(raw) && raw > 0) {
    const dt = new Date(raw);
    if (!Number.isNaN(dt.getTime())) return getTodayKey(dt);
  }
  if (typeof raw === 'string' && raw.trim()) {
    const dt = new Date(raw);
    if (!Number.isNaN(dt.getTime())) return getTodayKey(dt);
  }
  return '';
};

const parseMinutesOfDay = (hhmm) => {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(hhmm || '').trim());
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (!Number.isFinite(h) || !Number.isFinite(min) || h < 0 || h > 23 || min < 0 || min > 59) {
    return null;
  }
  return h * 60 + min;
};

/**
 * TDEE adaptativo: exige pelo menos 14 dias de registos de peso e calorias.
 * Sem base suficiente, devolve status 'insufficient' ("Dados insuficientes").
 */
export const evaluateAdaptiveTdee = (state = {}, options = {}) => {
  const minDays = Math.max(7, Number(options.minDays) || 14);
  const weightEntries = Array.isArray(state.weightLog) ? state.weightLog : [];
  const calorieLogs = Array.isArray(state.calorieLogs) ? state.calorieLogs : [];
  const baseGoal = Math.max(800, Number(state.calorieGoal) || 2400);

  const weightByDay = new Map();
  for (const w of weightEntries) {
    const dk = toDateKey(w?.dateKey || w?.date || w?.createdAt);
    const kg = Number(w?.weight ?? w?.kg ?? w?.value);
    if (dk && Number.isFinite(kg) && kg > 0) {
      weightByDay.set(dk, kg);
    }
  }

  const kcalByDay = new Map();
  for (const c of calorieLogs) {
    const dk = toDateKey(c?.dateKey || c?.date || c?.timestamp || c?.createdAt);
    const kcal = Number(c?.kcal ?? c?.calories ?? c?.amount ?? 0);
    if (dk && Number.isFinite(kcal) && kcal > 0) {
      kcalByDay.set(dk, (kcalByDay.get(dk) || 0) + kcal);
    }
  }

  const weightDaysCount = weightByDay.size;
  const calorieDaysCount = kcalByDay.size;

  if (weightDaysCount < minDays || calorieDaysCount < minDays) {
    return {
      status: 'insufficient',
      label: 'Dados insuficientes',
      requiredDays: minDays,
      weightDays: weightDaysCount,
      calorieDays: calorieDaysCount,
      suggestedGoalKcal: baseGoal,
      deltaKcal: 0,
      summary: `Requer pelo menos ${minDays} dias de peso e calorias (${weightDaysCount}/${minDays} dias de peso • ${calorieDaysCount}/${minDays} dias de calorias).`
    };
  }

  const sortedWeights = [...weightByDay.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .slice(-minDays);
  const halfW = Math.max(3, Math.floor(sortedWeights.length / 2));
  const startAvgKg =
    sortedWeights.slice(0, halfW).reduce((acc, [, kg]) => acc + kg, 0) / halfW;
  const endAvgKg =
    sortedWeights.slice(-halfW).reduce((acc, [, kg]) => acc + kg, 0) / halfW;

  const weightDeltaKg = Math.round((endAvgKg - startAvgKg) * 100) / 100;

  const sortedKcals = [...kcalByDay.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .slice(-minDays);
  const avgDailyIntake = Math.round(
    sortedKcals.reduce((acc, [, kcal]) => acc + kcal, 0) / sortedKcals.length
  );

  const impliedDailyEnergyDiff = Math.round((weightDeltaKg * 7700) / sortedWeights.length);
  const estimatedTdee = Math.max(1000, avgDailyIntake - impliedDailyEnergyDiff);

  const phase = String(state.caloriePhase || 'maintenance');
  const phaseOffset = phase === 'bulking' ? 250 : phase === 'cutting' ? -300 : 0;
  const targetCandidate = Math.max(1000, estimatedTdee + phaseOffset);
  const rawDelta = targetCandidate - baseGoal;

  if (Math.abs(rawDelta) < 80) {
    return {
      status: 'aligned',
      label: 'Meta alinhada',
      requiredDays: minDays,
      weightDays: weightDaysCount,
      calorieDays: calorieDaysCount,
      estimatedTdee,
      avgDailyIntake,
      weightDeltaKg,
      suggestedGoalKcal: baseGoal,
      deltaKcal: 0,
      summary: `TDEE estimado ~${estimatedTdee.toLocaleString('pt-BR')} kcal • Variação ${weightDeltaKg >= 0 ? '+' : ''}${String(weightDeltaKg).replace('.', ',')} kg.`
    };
  }

  const cappedDelta = Math.max(-250, Math.min(250, Math.round(rawDelta / 25) * 25));
  const suggestedGoalKcal = Math.max(1000, baseGoal + cappedDelta);

  return {
    status: 'adjust',
    label: cappedDelta > 0 ? `Sugestão +${cappedDelta} kcal` : `Sugestão ${cappedDelta} kcal`,
    requiredDays: minDays,
    weightDays: weightDaysCount,
    calorieDays: calorieDaysCount,
    estimatedTdee,
    avgDailyIntake,
    weightDeltaKg,
    suggestedGoalKcal,
    deltaKcal: cappedDelta,
    summary: `Média ${avgDailyIntake.toLocaleString('pt-BR')} kcal • Peso ${weightDeltaKg >= 0 ? '+' : ''}${String(weightDeltaKg).replace('.', ',')} kg em ${sortedWeights.length} dias.`
  };
};

/**
 * Avalia conflitos de horário entre janela de jejum e suplementos agendados,
 * e indica se há treino registado/ativo durante janela de jejum.
 */
export const evaluateFastingSupplementWorkout = (state = {}, nowMs = Date.now()) => {
  const jf = state.intermittentFasting || {};
  const supplements = Array.isArray(state.supplements) ? state.supplements : [];
  const activeSupps = supplements.filter((s) => s && s.active !== false);

  const isFastingActive = Boolean(jf.isFasting && jf.startedAt && jf.targetEndAt && nowMs < Number(jf.targetEndAt));
  const autoStartMin = parseMinutesOfDay(jf.autoStartTime);
  const autoEndMin = parseMinutesOfDay(jf.autoEndTime);

  const hasScheduledFastingWindow =
    isFastingActive ||
    (Boolean(jf.autoEnabled) && autoStartMin !== null && autoEndMin !== null);

  const conflicts = [];
  if (hasScheduledFastingWindow) {
    for (const supp of activeSupps) {
      const schedStr = String(supp.schedule || '');
      const timeMatch = /(\d{1,2}:\d{2})/.exec(schedStr);
      if (timeMatch) {
        const suppMin = parseMinutesOfDay(timeMatch[1]);
        if (suppMin !== null && autoStartMin !== null && autoEndMin !== null) {
          const inWindow =
            autoStartMin <= autoEndMin
              ? suppMin >= autoStartMin && suppMin <= autoEndMin
              : suppMin >= autoStartMin || suppMin <= autoEndMin;
          if (inWindow) {
            conflicts.push(`${supp.name} (${timeMatch[1]})`);
          }
        }
      } else if (isFastingActive && /jejum|manhã|manha|acordar/i.test(schedStr)) {
        conflicts.push(`${supp.name} (${schedStr})`);
      }
    }
  }

  const todayKey = getTodayKey(new Date(nowMs));
  const workoutLogs = Array.isArray(state.workoutLogs) ? state.workoutLogs : [];
  const todayWorkout = workoutLogs.find((w) => {
    const dk = toDateKey(w?.dateKey || w?.date || w?.id);
    if (dk === todayKey) return true;
    const ts = Number(w?.completedAt ?? w?.finishedAt ?? w?.timestamp ?? 0);
    return ts > 0 && getTodayKey(new Date(ts)) === todayKey;
  });

  const trainedInFasting = Boolean(todayWorkout && (isFastingActive || todayWorkout.fastedTraining));

  return {
    isFastingActive,
    hasScheduledFastingWindow,
    conflicts,
    trainedInFasting,
    hasTodayWorkout: Boolean(todayWorkout)
  };
};

/**
 * Calcula estimativa de dias restantes e alerta de reposição para suplementos
 * com base em quantidade/doses cadastradas ou ritmo de consumo recente.
 */
export const evaluateSupplementStock = (state = {}, nowMs = Date.now()) => {
  const supplements = Array.isArray(state.supplements) ? state.supplements : [];
  const logsMap = state.supplementLogs && typeof state.supplementLogs === 'object' ? state.supplementLogs : {};

  const recentKeys = new Set();
  const baseDt = new Date(nowMs);
  for (let i = 0; i < 14; i += 1) {
    const d = new Date(baseDt.getFullYear(), baseDt.getMonth(), baseDt.getDate() - i);
    recentKeys.add(getTodayKey(d));
  }

  const activeDaysCount = Math.max(
    1,
    Object.entries(logsMap).filter(([k, arr]) => recentKeys.has(k) && Array.isArray(arr) && arr.length > 0).length
  );

  const items = supplements
    .filter((s) => s && s.active !== false)
    .map((supp) => {
      const totalDoses = Number(supp.stockDoses ?? supp.remainingDoses ?? supp.quantity ?? 0);
      if (!Number.isFinite(totalDoses) || totalDoses <= 0) {
        return {
          id: supp.id,
          name: supp.name,
          tracked: false,
          daysRemaining: null,
          needsRestock: false,
          label: 'Controle de estoque não definido'
        };
      }

      let takenInWindow = 0;
      for (const [k, ids] of Object.entries(logsMap)) {
        if (recentKeys.has(k) && Array.isArray(ids) && ids.includes(supp.id)) {
          takenInWindow += 1;
        }
      }

      const dailyRate = takenInWindow > 0 ? Math.max(0.5, takenInWindow / activeDaysCount) : 1;
      const daysRemaining = Math.max(0, Math.floor(totalDoses / dailyRate));
      const restockThreshold = Math.max(3, Number(supp.restockThresholdDays) || 7);
      const needsRestock = daysRemaining <= restockThreshold;

      return {
        id: supp.id,
        name: supp.name,
        tracked: true,
        daysRemaining,
        needsRestock,
        label:
          daysRemaining === 0
            ? 'Estoque zerado • Repor agora'
            : needsRestock
            ? `Repor em breve (~${daysRemaining} ${daysRemaining === 1 ? 'dia' : 'dias'})`
            : `~${daysRemaining} dias restantes`
      };
    });

  const restockAlerts = items.filter((it) => it.tracked && it.needsRestock);

  return {
    items,
    restockAlerts,
    hasRestockAlert: restockAlerts.length > 0
  };
};
