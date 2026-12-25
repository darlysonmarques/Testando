import { getTodayKey } from './dates.js';
import { daysBetween, lastNDays, normalizeWeightLog } from './history.js';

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
 * TDEE adaptativo: compara as calorias dos últimos 28 dias (histórico diário) com a tendência do peso.
 * Exige 14 dias de calorias e 4 pesagens espalhadas por 14 dias; senão devolve 'insufficient'.
 */
export const evaluateAdaptiveTdee = (state = {}, options = {}) => {
  const minDays = Math.max(7, Number(options.minDays) || 14);
  const minWeights = 4;
  const windowDays = 28;
  const todayKey = options.todayKey || getTodayKey();
  const baseGoal = Math.max(800, Number(state.calorieGoal) || 2400);
  const keys = new Set(lastNDays(windowDays + 1, todayKey));
  keys.delete(todayKey); // hoje ainda está incompleto

  const totals = state.dayTotals || {};
  // Dias com menos de 800 kcal quase sempre são registro incompleto.
  const intakes = [...keys].map((k) => Number(totals[k] && totals[k].kcal) || 0).filter((v) => v >= 800);
  const weights = normalizeWeightLog(state.weightLog).filter((e) => keys.has(e.date) || e.date === todayKey);
  const span = weights.length ? daysBetween(weights[0].date, weights[weights.length - 1].date) : 0;

  if (intakes.length < minDays || weights.length < minWeights || span < minDays) {
    return {
      status: 'insufficient',
      label: 'Dados insuficientes',
      requiredDays: minDays,
      weightDays: weights.length,
      calorieDays: intakes.length,
      suggestedGoalKcal: baseGoal,
      deltaKcal: 0,
      summary: `Precisa de ${minDays} dias de calorias (${intakes.length}/${minDays}) e ${minWeights} pesagens ao longo de ${minDays} dias (${weights.length}/${minWeights}, ${span}/${minDays} dias).`
    };
  }

  // Inclinação por mínimos quadrados: uma pesagem fora do normal pesa menos no resultado.
  const points = weights.map((e) => ({ x: daysBetween(weights[0].date, e.date), y: e.kg }));
  const mx = points.reduce((a, p) => a + p.x, 0) / points.length;
  const my = points.reduce((a, p) => a + p.y, 0) / points.length;
  const slope =
    points.reduce((a, p) => a + (p.x - mx) * (p.y - my), 0) / points.reduce((a, p) => a + (p.x - mx) ** 2, 0);

  const weightDeltaKg = Math.round(slope * span * 100) / 100;
  const avgDailyIntake = Math.round(intakes.reduce((a, v) => a + v, 0) / intakes.length);
  const estimatedTdee = Math.max(1000, Math.round(avgDailyIntake - slope * 7700));

  const phase = String(state.caloriePhase || 'maintenance');
  const phaseOffset = phase === 'bulking' ? 250 : phase === 'cutting' ? -300 : 0;
  const rawDelta = Math.max(1000, estimatedTdee + phaseOffset) - baseGoal;
  const common = {
    requiredDays: minDays,
    weightDays: weights.length,
    calorieDays: intakes.length,
    estimatedTdee,
    avgDailyIntake,
    weightDeltaKg
  };
  const summary = `Média de ${avgDailyIntake.toLocaleString('pt-BR')} kcal e peso ${weightDeltaKg >= 0 ? '+' : ''}${String(weightDeltaKg).replace('.', ',')} kg em ${span} dias.`;

  if (Math.abs(rawDelta) < 80) {
    return { ...common, status: 'aligned', label: 'Meta alinhada', suggestedGoalKcal: baseGoal, deltaKcal: 0, summary };
  }

  const cappedDelta = Math.max(-250, Math.min(250, Math.round(rawDelta / 25) * 25));
  return {
    ...common,
    status: 'adjust',
    label: cappedDelta > 0 ? `Sugestão +${cappedDelta} kcal` : `Sugestão ${cappedDelta} kcal`,
    suggestedGoalKcal: Math.max(1000, baseGoal + cappedDelta),
    deltaKcal: cappedDelta,
    summary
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
