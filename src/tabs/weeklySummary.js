import { formatIsoDateKey, parseLocalDateKey } from './dates.js';

export const buildDateKeyRange = (endDateObj, daysCount = 7) => {
  const keys = [];
  const base = new Date(endDateObj.getFullYear(), endDateObj.getMonth(), endDateObj.getDate());
  for (let offset = daysCount - 1; offset >= 0; offset--) {
    const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() - offset);
    keys.push(formatIsoDateKey(d.getFullYear(), d.getMonth(), d.getDate()));
  }
  return keys;
};

const extractDateKeyFromWorkoutLog = (log) => {
  if (!log || typeof log !== 'object') return '';
  if (typeof log.dateKey === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(log.dateKey)) {
    return log.dateKey;
  }
  if (typeof log.id === 'string') {
    const m = /^wlog-(\d{10,})/.exec(log.id);
    if (m) {
      const dt = new Date(Number(m[1]));
      if (!Number.isNaN(dt.getTime())) {
        return formatIsoDateKey(dt.getFullYear(), dt.getMonth(), dt.getDate());
      }
    }
  }
  return '';
};

const extractDateKeyFromCardioLog = (log) => {
  if (!log || typeof log !== 'object') return '';
  if (typeof log.dateKey === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(log.dateKey)) {
    return log.dateKey;
  }
  if (typeof log.id === 'string') {
    const m = /^clog-(\d{10,})/.exec(log.id);
    if (m) {
      const dt = new Date(Number(m[1]));
      if (!Number.isNaN(dt.getTime())) {
        return formatIsoDateKey(dt.getFullYear(), dt.getMonth(), dt.getDate());
      }
    }
  }
  return '';
};

const averageOfNumbers = (arr) => {
  const valid = arr.filter((n) => typeof n === 'number' && Number.isFinite(n) && n > 0);
  if (valid.length === 0) return null;
  return valid.reduce((acc, v) => acc + v, 0) / valid.length;
};

const summarizePeriod = (state, dateKeys) => {
  const keySet = new Set(dateKeys);
  const dayTotals = state?.dayTotals && typeof state.dayTotals === 'object' ? state.dayTotals : {};
  const stepsHistory = state?.stepsHistory && typeof state.stepsHistory === 'object' ? state.stepsHistory : {};
  const workoutLogs = Array.isArray(state?.workoutLogs) ? state.workoutLogs : [];
  const cardioLogs = Array.isArray(state?.cardioLogs) ? state.cardioLogs : [];
  const sleepLogs = Array.isArray(state?.sleepTracker?.logs) ? state.sleepTracker.logs : [];
  const weightLog = Array.isArray(state?.weightLog) ? state.weightLog : [];

  let strengthSessions = 0;
  let cardioSessions = 0;
  let strengthVolumeKg = 0;
  let cardioMinutes = 0;

  workoutLogs.forEach((w) => {
    const dk = extractDateKeyFromWorkoutLog(w);
    if (dk && keySet.has(dk)) {
      strengthSessions += 1;
      strengthVolumeKg += Math.max(0, Number(w.totalVolumeKg) || 0);
    }
  });

  cardioLogs.forEach((c) => {
    const dk = extractDateKeyFromCardioLog(c);
    if (dk && keySet.has(dk)) {
      cardioSessions += 1;
      cardioMinutes += Math.max(0, Number(c.durationMin) || 0);
    }
  });

  const calorieVals = [];
  const waterVals = [];
  const stepVals = [];
  const sleepHoursVals = [];

  dateKeys.forEach((dk) => {
    const dtEntry = dayTotals[dk];
    if (dtEntry && typeof dtEntry === 'object') {
      const kcal = Number(dtEntry.kcal || dtEntry.calories || 0);
      if (kcal > 0) calorieVals.push(kcal);
      const water = Number(dtEntry.waterMl || 0);
      if (water > 0) waterVals.push(water);
    }
    const stEntry = stepsHistory[dk];
    const stVal = typeof stEntry === 'number' ? stEntry : Number(stEntry?.steps || 0);
    if (stVal > 0) stepVals.push(stVal);
  });

  sleepLogs.forEach((sl) => {
    if (!sl || !sl.dateKey || !keySet.has(sl.dateKey)) return;
    const mins = Number(sl.durationMinutes || 0);
    if (mins > 0) sleepHoursVals.push(mins / 60);
  });

  // Variação de peso: último registro do período menos o ponto de partida.
  // O histórico de peso grava a data em `date` (aceita `dateKey` de versões antigas).
  // O ponto de partida é o último registro ANTES do período (até 14 dias atrás), para que
  // uma única pesagem na semana já mostre a variação; sem isso, usa o primeiro do período.
  const weightKey = (entry) => (typeof entry?.date === 'string' ? entry.date : entry?.dateKey);
  const weightEntries = weightLog
    .map((entry) => ({ dateKey: weightKey(entry), kg: Number(entry?.kg ?? entry?.weight) }))
    .filter((entry) => typeof entry.dateKey === 'string' && Number.isFinite(entry.kg) && entry.kg > 0)
    .sort((a, b) => a.dateKey.localeCompare(b.dateKey));

  const firstKey = dateKeys[0];
  const periodWeights = weightEntries.filter((entry) => keySet.has(entry.dateKey));
  let baselineKg = null;
  if (periodWeights.length > 0) {
    const before = weightEntries.filter((entry) => entry.dateKey < firstKey);
    const lastBefore = before[before.length - 1];
    const startDate = parseLocalDateKey(firstKey);
    const beforeDate = lastBefore ? parseLocalDateKey(lastBefore.dateKey) : null;
    const gapDays = startDate && beforeDate ? Math.round((startDate - beforeDate) / 86400000) : Infinity;
    baselineKg = lastBefore && gapDays <= 14 ? lastBefore.kg : periodWeights[0].kg;
  }
  const lastKg = periodWeights.length ? periodWeights[periodWeights.length - 1].kg : null;
  const weightDeltaKg =
    lastKg !== null && baselineKg !== null && (periodWeights.length >= 2 || baselineKg !== lastKg)
      ? Math.round((lastKg - baselineKg) * 10) / 10
      : null;

  return {
    workoutsCount: strengthSessions + cardioSessions,
    strengthSessions,
    cardioSessions,
    strengthVolumeKg: Math.round(strengthVolumeKg),
    cardioMinutes: Math.round(cardioMinutes),
    daysWithCalories: calorieVals.length,
    daysWithWater: waterVals.length,
    daysWithSteps: stepVals.length,
    daysWithSleep: sleepHoursVals.length,
    avgCalories: averageOfNumbers(calorieVals),
    avgWaterMl: averageOfNumbers(waterVals),
    avgSteps: averageOfNumbers(stepVals),
    avgSleepHours: averageOfNumbers(sleepHoursVals),
    weightDeltaKg
  };
};

export const buildWeeklySummaryComparison = (state, nowDate = new Date()) => {
  const baseDay = new Date(nowDate.getFullYear(), nowDate.getMonth(), nowDate.getDate());
  const currentKeys = buildDateKeyRange(baseDay, 7);
  const prevEndDay = new Date(baseDay.getFullYear(), baseDay.getMonth(), baseDay.getDate() - 7);
  const previousKeys = buildDateKeyRange(prevEndDay, 7);

  const current = summarizePeriod(state, currentKeys);
  const previous = summarizePeriod(state, previousKeys);

  const isSunday = baseDay.getDay() === 0;
  const startParsed = parseLocalDateKey(currentKeys[0]);
  const endParsed = parseLocalDateKey(currentKeys[currentKeys.length - 1]);
  const periodLabel =
    startParsed && endParsed
      ? `${String(startParsed.getDate()).padStart(2, '0')}/${String(startParsed.getMonth() + 1).padStart(2, '0')} a ${String(endParsed.getDate()).padStart(2, '0')}/${String(endParsed.getMonth() + 1).padStart(2, '0')}`
      : 'Últimos 7 dias';

  return {
    current,
    previous,
    isSunday,
    periodLabel
  };
};
