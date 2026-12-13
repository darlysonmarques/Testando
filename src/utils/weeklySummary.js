import { formatIsoDateKey, parseLocalDateKey } from './dates.js';

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

// Ordem em que os indicadores aparecem no card (os 4 primeiros ficam visíveis).
const INDICATOR_PRIORITY = [
  'workouts',
  'sleep',
  'water',
  'calories',
  'steps',
  'weight',
  'volume',
  'selfcare',
  'tasks',
  'expense',
  'income'
];

const fmtInt = (n) => Math.round(Number(n) || 0).toLocaleString('pt-BR');
const fmtDec1 = (n) => (Math.round((Number(n) || 0) * 10) / 10).toFixed(1).replace('.', ',');
const fmtBRL = (v) =>
  `R$ ${Number(v || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export const buildDateKeyRange = (endDateObj, daysCount = 7) => {
  const keys = [];
  const base = new Date(endDateObj.getFullYear(), endDateObj.getMonth(), endDateObj.getDate());
  for (let offset = daysCount - 1; offset >= 0; offset--) {
    const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() - offset);
    keys.push(formatIsoDateKey(d.getFullYear(), d.getMonth(), d.getDate()));
  }
  return keys;
};

const extractDateKeyFromPrefixedId = (id, prefix) => {
  if (typeof id !== 'string') return '';
  const m = new RegExp('^' + prefix + '(\\d{10,})').exec(id);
  if (!m) return '';
  const dt = new Date(Number(m[1]));
  if (Number.isNaN(dt.getTime())) return '';
  return formatIsoDateKey(dt.getFullYear(), dt.getMonth(), dt.getDate());
};

const extractDateKeyFromWorkoutLog = (log) => {
  if (!log || typeof log !== 'object') return '';
  if (typeof log.dateKey === 'string' && DATE_RE.test(log.dateKey)) return log.dateKey;
  if (typeof log.date === 'string' && DATE_RE.test(log.date)) return log.date;
  return extractDateKeyFromPrefixedId(log.id, 'wlog-');
};

const extractDateKeyFromCardioLog = (log) => {
  if (!log || typeof log !== 'object') return '';
  if (typeof log.dateKey === 'string' && DATE_RE.test(log.dateKey)) return log.dateKey;
  if (typeof log.date === 'string' && DATE_RE.test(log.date)) return log.date;
  return extractDateKeyFromPrefixedId(log.id, 'clog-');
};

const extractDateKeyFromAny = (obj, fallback = '') => {
  if (!obj || typeof obj !== 'object') return fallback;
  if (typeof obj.dateKey === 'string' && DATE_RE.test(obj.dateKey)) return obj.dateKey;
  if (typeof obj.date === 'string' && DATE_RE.test(obj.date)) return obj.date;
  const rawTs = obj.completedAt ?? obj.finishedAt ?? obj.updatedAt ?? obj.timestamp ?? obj.createdAt;
  if (typeof rawTs === 'number' && Number.isFinite(rawTs) && rawTs > 0) {
    const dt = new Date(rawTs);
    if (!Number.isNaN(dt.getTime())) {
      return formatIsoDateKey(dt.getFullYear(), dt.getMonth(), dt.getDate());
    }
  }
  if (typeof rawTs === 'string' && rawTs.trim()) {
    const dt = new Date(rawTs);
    if (!Number.isNaN(dt.getTime())) {
      return formatIsoDateKey(dt.getFullYear(), dt.getMonth(), dt.getDate());
    }
  }
  return fallback;
};

// Data em que a tarefa foi CONCLUÍDA (o app grava `completedDate`).
// Nunca cai para createdAt/updatedAt, que apontariam para o dia errado.
const extractTaskDoneKey = (td) => {
  if (!td || typeof td !== 'object') return '';
  if (typeof td.completedDate === 'string' && DATE_RE.test(td.completedDate)) return td.completedDate;
  if (td.completedAt !== undefined && td.completedAt !== null) {
    return extractDateKeyFromAny({ completedAt: td.completedAt }, '');
  }
  return '';
};

const averageOfNumbers = (arr) => {
  const valid = arr.filter((n) => typeof n === 'number' && Number.isFinite(n) && n > 0);
  if (valid.length === 0) return null;
  return valid.reduce((acc, v) => acc + v, 0) / valid.length;
};

// Média que ignora "hoje" (dia ainda em andamento) quando existem dias fechados.
const averageExcludingToday = (entries, todayKey) => {
  const past = entries.filter((e) => e.dk !== todayKey);
  if (past.length > 0 && past.length < entries.length) {
    return { avg: averageOfNumbers(past.map((e) => e.v)), excluded: true };
  }
  return { avg: averageOfNumbers(entries.map((e) => e.v)), excluded: false };
};

const computeMaxConsecutiveDays = (orderedDateKeys, activeKeySet) => {
  let best = 0;
  let cur = 0;
  for (let i = 0; i < orderedDateKeys.length; i += 1) {
    if (activeKeySet.has(orderedDateKeys[i])) {
      cur += 1;
      if (cur > best) best = cur;
    } else {
      cur = 0;
    }
  }
  return best;
};

// Sequência REAL de dias seguidos com treino (força ou cárdio).
// Se hoje ainda não treinou, a sequência de ontem continua valendo.
const computeWorkoutStreak = (state, todayKey) => {
  const active = new Set();
  (Array.isArray(state?.workoutLogs) ? state.workoutLogs : []).forEach((w) => {
    const dk = extractDateKeyFromWorkoutLog(w);
    if (dk) active.add(dk);
  });
  (Array.isArray(state?.cardioLogs) ? state.cardioLogs : []).forEach((c) => {
    const dk = extractDateKeyFromCardioLog(c);
    if (dk) active.add(dk);
  });
  const start = parseLocalDateKey(todayKey);
  if (!start) return 0;
  const cursor = new Date(start.getFullYear(), start.getMonth(), start.getDate());
  if (!active.has(todayKey)) cursor.setDate(cursor.getDate() - 1);
  let streak = 0;
  while (streak < 3650) {
    const k = formatIsoDateKey(cursor.getFullYear(), cursor.getMonth(), cursor.getDate());
    if (!active.has(k)) break;
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
};

// higherIsBetter: true | false | null (null = sem julgamento de bom/ruim)
const computeDeltaMeta = (curVal, prevVal, higherIsBetter = true) => {
  if (typeof curVal !== 'number' || !Number.isFinite(curVal)) {
    return { diff: null, pct: null, direction: 'none', favorable: null };
  }
  if (typeof prevVal !== 'number' || !Number.isFinite(prevVal)) {
    return { diff: null, pct: null, direction: 'new', favorable: null };
  }
  const rawDiff = curVal - prevVal;
  const diff = Math.round(rawDiff * 10) / 10;
  if (Math.abs(diff) < 0.05) {
    return { diff: 0, pct: 0, direction: 'flat', favorable: null };
  }
  const direction = diff > 0 ? 'up' : 'down';
  const pct = prevVal !== 0 ? Math.round(((curVal - prevVal) / Math.abs(prevVal)) * 1000) / 10 : null;
  let favorable = null;
  if (higherIsBetter === true) favorable = diff > 0;
  else if (higherIsBetter === false) favorable = diff < 0;
  return { diff, pct, direction, favorable };
};

// Calorias: depende da fase. Cutting = menos é melhor, Bulking = mais é melhor.
const caloriesHigherIsBetter = (phase) => {
  if (phase === 'cutting') return false;
  if (phase === 'bulking') return true;
  return null;
};

// Peso: julga a VARIAÇÃO do período conforme a fase.
const weightDeltaMeta = (deltaKg, phase) => {
  if (typeof deltaKg !== 'number' || !Number.isFinite(deltaKg)) {
    return { diff: null, pct: null, direction: 'none', favorable: null };
  }
  if (Math.abs(deltaKg) < 0.05) {
    return { diff: 0, pct: 0, direction: 'flat', favorable: null };
  }
  const direction = deltaKg > 0 ? 'up' : 'down';
  let favorable = null;
  if (phase === 'cutting') favorable = deltaKg < 0;
  else if (phase === 'bulking') favorable = deltaKg > 0;
  else if (Math.abs(deltaKg) < 0.3) favorable = true;
  return { diff: deltaKg, pct: null, direction, favorable };
};

const summarizePeriod = (state, dateKeys, todayKey) => {
  const keySet = new Set(dateKeys);
  const dayTotals = state?.dayTotals && typeof state.dayTotals === 'object' ? state.dayTotals : {};
  const stepsHistory = state?.stepsHistory && typeof state.stepsHistory === 'object' ? state.stepsHistory : {};
  const workoutLogs = Array.isArray(state?.workoutLogs) ? state.workoutLogs : [];
  const cardioLogs = Array.isArray(state?.cardioLogs) ? state.cardioLogs : [];
  const sleepLogs = Array.isArray(state?.sleepTracker?.logs) ? state.sleepTracker.logs : [];
  const weightLog = Array.isArray(state?.weightLog) ? state.weightLog : [];
  const selfCareLogs = state?.selfCareLogs && typeof state.selfCareLogs === 'object' ? state.selfCareLogs : {};
  const todos = Array.isArray(state?.todos) ? state.todos : [];
  const finEntries = Array.isArray(state?.finances?.entries) ? state.finances.entries : [];

  let strengthSessions = 0;
  let cardioSessions = 0;
  let strengthVolumeKg = 0;
  let cardioMinutes = 0;
  let maxSingleWorkoutVolumeKg = 0;
  const activeDaySet = new Set();

  workoutLogs.forEach((w) => {
    const dk = extractDateKeyFromWorkoutLog(w);
    if (dk && keySet.has(dk)) {
      strengthSessions += 1;
      activeDaySet.add(dk);
      const vol = Math.max(0, Number(w.totalVolumeKg) || 0);
      strengthVolumeKg += vol;
      if (vol > maxSingleWorkoutVolumeKg) maxSingleWorkoutVolumeKg = vol;
    }
  });

  cardioLogs.forEach((c) => {
    const dk = extractDateKeyFromCardioLog(c);
    if (dk && keySet.has(dk)) {
      cardioSessions += 1;
      activeDaySet.add(dk);
      cardioMinutes += Math.max(0, Number(c.durationMin) || 0);
    }
  });

  const calorieEntries = [];
  const waterEntries = [];
  const stepEntries = [];
  const sleepHoursVals = [];
  let maxDaySteps = 0;
  let totalSteps = 0;

  dateKeys.forEach((dk) => {
    const dtEntry = dayTotals[dk];
    if (dtEntry && typeof dtEntry === 'object') {
      const kcal = Number(dtEntry.kcal || dtEntry.calories || 0);
      if (kcal > 0) {
        calorieEntries.push({ dk, v: kcal });
        activeDaySet.add(dk);
      }
      const water = Number(dtEntry.waterMl || 0);
      if (water > 0) {
        waterEntries.push({ dk, v: water });
        activeDaySet.add(dk);
      }
    }
    const stEntry = stepsHistory[dk];
    const stVal = typeof stEntry === 'number' ? stEntry : Number(stEntry?.steps || 0);
    if (stVal > 0) {
      stepEntries.push({ dk, v: stVal });
      totalSteps += stVal;
      activeDaySet.add(dk);
      if (stVal > maxDaySteps) maxDaySteps = stVal;
    }
  });

  sleepLogs.forEach((sl) => {
    if (!sl || !sl.dateKey || !keySet.has(sl.dateKey)) return;
    const mins = Number(sl.durationMinutes || 0);
    if (mins > 0) {
      sleepHoursVals.push(mins / 60);
      activeDaySet.add(sl.dateKey);
    }
  });

  let selfCareCompletions = 0;
  let daysWithSelfCare = 0;
  dateKeys.forEach((dk) => {
    const doneArr = Array.isArray(selfCareLogs[dk]) ? selfCareLogs[dk] : [];
    if (doneArr.length > 0) {
      selfCareCompletions += doneArr.length;
      daysWithSelfCare += 1;
      activeDaySet.add(dk);
    }
  });

  let tasksCompleted = 0;
  todos.forEach((td) => {
    if (!td || !td.completed) return;
    const doneDk = extractTaskDoneKey(td);
    if (doneDk && keySet.has(doneDk)) {
      tasksCompleted += 1;
      activeDaySet.add(doneDk);
    }
  });

  let financeIncome = 0;
  let financeExpense = 0;
  finEntries.forEach((fe) => {
    if (!fe) return;
    const dk = extractDateKeyFromAny(fe, '');
    if (!dk || !keySet.has(dk)) return;
    const rawAmt = Number(fe.amount || 0);
    const absAmt = Math.abs(rawAmt);
    // O app grava despesas com valor positivo e `kind: 'expense'`:
    // o tipo manda; o sinal só decide quando o tipo não existe.
    const isIncome = fe.kind === 'income' || (fe.kind !== 'expense' && rawAmt > 0);
    if (isIncome) financeIncome += absAmt;
    else financeExpense += absAmt;
  });

  const weightKey = (entry) => (typeof entry?.date === 'string' ? entry.date : entry?.dateKey);
  const weightEntries = weightLog
    .map((entry) => ({ dateKey: weightKey(entry), kg: Number(entry?.kg ?? entry?.weight) }))
    .filter((entry) => typeof entry.dateKey === 'string' && DATE_RE.test(entry.dateKey) && Number.isFinite(entry.kg) && entry.kg > 0)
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

  const cal = averageExcludingToday(calorieEntries, todayKey);
  const wat = averageExcludingToday(waterEntries, todayKey);
  const stp = averageExcludingToday(stepEntries, todayKey);

  const estimatedDistanceKm = totalSteps > 0 ? Math.round(((totalSteps * 0.72) / 1000) * 10) / 10 : null;

  return {
    daysCount: dateKeys.length,
    activeDaysCount: activeDaySet.size,
    bestStreakDays: computeMaxConsecutiveDays(dateKeys, activeDaySet),
    workoutsCount: strengthSessions + cardioSessions,
    strengthSessions,
    cardioSessions,
    strengthVolumeKg: Math.round(strengthVolumeKg),
    maxSingleWorkoutVolumeKg: Math.round(maxSingleWorkoutVolumeKg),
    cardioMinutes: Math.round(cardioMinutes),
    daysWithCalories: calorieEntries.length,
    daysWithWater: waterEntries.length,
    daysWithSteps: stepEntries.length,
    daysWithSleep: sleepHoursVals.length,
    daysWithSelfCare,
    selfCareCompletions,
    tasksCompleted,
    financeIncome: Math.round(financeIncome * 100) / 100,
    financeExpense: Math.round(financeExpense * 100) / 100,
    avgCalories: cal.avg,
    avgWaterMl: wat.avg,
    avgSteps: stp.avg,
    todayExcluded: cal.excluded || wat.excluded || stp.excluded,
    maxDaySteps: Math.round(maxDaySteps),
    estimatedDistanceKm,
    avgSleepHours: averageOfNumbers(sleepHoursVals),
    weightDeltaKg,
    latestWeightKg: lastKg
  };
};

const formatRangeLabel = (keys, fallback) => {
  if (!Array.isArray(keys) || keys.length === 0) return fallback;
  const s = parseLocalDateKey(keys[0]);
  const e = parseLocalDateKey(keys[keys.length - 1]);
  if (!s || !e) return fallback;
  return `${String(s.getDate()).padStart(2, '0')}/${String(s.getMonth() + 1).padStart(2, '0')} a ${String(e.getDate()).padStart(2, '0')}/${String(e.getMonth() + 1).padStart(2, '0')}`;
};

const buildHeadline = (indicators) => {
  if (indicators.length === 0) {
    return { headline: 'Sem registros neste período.', headlineTone: 'neutral' };
  }
  const scored = indicators.filter(
    (ind) =>
      ind.delta &&
      (ind.delta.direction === 'up' || ind.delta.direction === 'down') &&
      typeof ind.delta.favorable === 'boolean'
  );
  const good = scored.filter((ind) => ind.delta.favorable).length;
  const bad = scored.length - good;

  if (scored.length === 0) {
    return { headline: 'Ainda sem base anterior para comparar.', headlineTone: 'neutral' };
  }
  if (bad === 0) {
    return {
      headline: good === 1 ? '1 indicador melhorou.' : `${good} indicadores melhoraram.`,
      headlineTone: 'good'
    };
  }
  if (good === 0) {
    return {
      headline: bad === 1 ? '1 indicador piorou.' : `${bad} indicadores pioraram.`,
      headlineTone: 'warn'
    };
  }
  return {
    headline: `${good} ${good === 1 ? 'melhorou' : 'melhoraram'}, ${bad} ${bad === 1 ? 'piorou' : 'pioraram'}.`,
    headlineTone: 'neutral'
  };
};

export const buildSmartSummaryByMode = (state, mode = '7d', nowDate = new Date()) => {
  const baseDay = new Date(nowDate.getFullYear(), nowDate.getMonth(), nowDate.getDate());
  const todayKey = formatIsoDateKey(baseDay.getFullYear(), baseDay.getMonth(), baseDay.getDate());
  const phase = typeof state?.caloriePhase === 'string' ? state.caloriePhase : 'maintenance';

  // Só existem dois períodos: 7 dias (padrão) e 30 dias. Qualquer outro valor cai em 7 dias.
  const periodDays = mode === '30d' ? 30 : 7;
  const normalizedMode = periodDays === 30 ? '30d' : '7d';
  const modeLabel = periodDays === 30 ? 'Últimos 30 dias' : 'Últimos 7 dias';
  const compareLabel = periodDays === 30 ? 'vs. 30 dias anteriores' : 'vs. 7 dias anteriores';

  const currentKeys = buildDateKeyRange(baseDay, periodDays);
  const prevEnd = new Date(baseDay.getFullYear(), baseDay.getMonth(), baseDay.getDate() - periodDays);
  const previousKeys = buildDateKeyRange(prevEnd, periodDays);

  const current = summarizePeriod(state, currentKeys, todayKey);
  const previous = summarizePeriod(state, previousKeys, todayKey);

  const indicators = [];

  if (current.workoutsCount > 0 || previous.workoutsCount > 0) {
    const fmtW = (n) => (n === 1 ? '1 treino' : `${n} treinos`);
    indicators.push({
      id: 'workouts',
      category: 'workout',
      label: 'Treinos',
      currentValue: current.workoutsCount,
      previousValue: previous.workoutsCount,
      formattedCurrent: fmtW(current.workoutsCount),
      formattedPrevious: fmtW(previous.workoutsCount),
      short: fmtW(current.workoutsCount),
      delta: computeDeltaMeta(current.workoutsCount, previous.workoutsCount, true),
      details: [
        `Força: ${current.strengthSessions} • Cárdio: ${current.cardioSessions}`,
        current.cardioMinutes > 0 ? `Tempo de cárdio: ${current.cardioMinutes} min` : null
      ].filter(Boolean)
    });
  }

  if (current.strengthVolumeKg > 0 || previous.strengthVolumeKg > 0) {
    indicators.push({
      id: 'volume',
      category: 'workout',
      label: 'Volume de treino',
      currentValue: current.strengthVolumeKg,
      previousValue: previous.strengthVolumeKg,
      formattedCurrent: `${fmtInt(current.strengthVolumeKg)} kg`,
      formattedPrevious: `${fmtInt(previous.strengthVolumeKg)} kg`,
      short: `${fmtInt(current.strengthVolumeKg)} kg levantados`,
      delta: computeDeltaMeta(current.strengthVolumeKg, previous.strengthVolumeKg, true),
      details: [
        current.maxSingleWorkoutVolumeKg > 0
          ? `Maior sessão: ${fmtInt(current.maxSingleWorkoutVolumeKg)} kg`
          : null
      ].filter(Boolean)
    });
  }

  if (current.avgCalories !== null || previous.avgCalories !== null) {
    const phaseNote =
      phase === 'cutting'
        ? 'Fase Cutting: menos calorias é o esperado.'
        : phase === 'bulking'
          ? 'Fase Bulking: mais calorias é o esperado.'
          : 'Manutenção: sem julgamento de melhor ou pior.';
    indicators.push({
      id: 'calories',
      category: 'nutrition',
      label: 'Calorias (média)',
      currentValue: current.avgCalories,
      previousValue: previous.avgCalories,
      formattedCurrent: current.avgCalories !== null ? `${fmtInt(current.avgCalories)} kcal/dia` : 'Sem registros',
      formattedPrevious: previous.avgCalories !== null ? `${fmtInt(previous.avgCalories)} kcal/dia` : 'Sem registros',
      short: current.avgCalories !== null ? `${fmtInt(current.avgCalories)} kcal/dia` : null,
      delta: computeDeltaMeta(current.avgCalories, previous.avgCalories, caloriesHigherIsBetter(phase)),
      details: [
        current.daysWithCalories > 0
          ? `Dias registrados: ${current.daysWithCalories}/${current.daysCount}`
          : 'Sem dias registrados no período',
        phaseNote
      ]
    });
  }

  if (current.avgWaterMl !== null || previous.avgWaterMl !== null) {
    indicators.push({
      id: 'water',
      category: 'hydration',
      label: 'Água (média)',
      currentValue: current.avgWaterMl,
      previousValue: previous.avgWaterMl,
      formattedCurrent: current.avgWaterMl !== null ? `${fmtDec1(current.avgWaterMl / 1000)} L/dia` : 'Sem registros',
      formattedPrevious: previous.avgWaterMl !== null ? `${fmtDec1(previous.avgWaterMl / 1000)} L/dia` : 'Sem registros',
      short: current.avgWaterMl !== null ? `${fmtDec1(current.avgWaterMl / 1000)} L de água/dia` : null,
      delta: computeDeltaMeta(current.avgWaterMl, previous.avgWaterMl, true),
      details: [
        current.daysWithWater > 0
          ? `Dias com registro: ${current.daysWithWater}/${current.daysCount}`
          : 'Sem registros no período'
      ]
    });
  }

  if (current.avgSleepHours !== null || previous.avgSleepHours !== null) {
    const fmtH = (v) => (typeof v === 'number' ? `${fmtDec1(v)} h/noite` : 'Sem registros');
    indicators.push({
      id: 'sleep',
      category: 'sleep',
      label: 'Sono (média)',
      currentValue: current.avgSleepHours,
      previousValue: previous.avgSleepHours,
      formattedCurrent: fmtH(current.avgSleepHours),
      formattedPrevious: fmtH(previous.avgSleepHours),
      short: current.avgSleepHours !== null ? `${fmtDec1(current.avgSleepHours)} h de sono` : null,
      delta: computeDeltaMeta(current.avgSleepHours, previous.avgSleepHours, true),
      details: [
        current.daysWithSleep > 0
          ? `Noites registradas: ${current.daysWithSleep}/${current.daysCount}`
          : 'Sem noites registradas no período'
      ]
    });
  }

  if (current.avgSteps !== null || previous.avgSteps !== null) {
    indicators.push({
      id: 'steps',
      category: 'steps',
      label: 'Passos (média)',
      currentValue: current.avgSteps,
      previousValue: previous.avgSteps,
      formattedCurrent: current.avgSteps !== null ? `${fmtInt(current.avgSteps)}/dia` : 'Sem registros',
      formattedPrevious: previous.avgSteps !== null ? `${fmtInt(previous.avgSteps)}/dia` : 'Sem registros',
      short: current.avgSteps !== null ? `${fmtInt(current.avgSteps)} passos/dia` : null,
      delta: computeDeltaMeta(current.avgSteps, previous.avgSteps, true),
      details: [
        current.estimatedDistanceKm !== null
          ? `Distância estimada: ${String(current.estimatedDistanceKm).replace('.', ',')} km`
          : null,
        current.maxDaySteps > 0 ? `Melhor dia: ${fmtInt(current.maxDaySteps)} passos` : null,
        current.daysWithSteps > 0 ? `Dias com passos: ${current.daysWithSteps}/${current.daysCount}` : null
      ].filter(Boolean)
    });
  }

  if (current.latestWeightKg !== null) {
    const fmtKg = (v) => (typeof v === 'number' ? `${fmtDec1(v)} kg` : 'Sem registros');
    const wd = current.weightDeltaKg;
    indicators.push({
      id: 'weight',
      category: 'body',
      label: 'Peso',
      currentValue: current.latestWeightKg,
      previousValue: previous.latestWeightKg,
      formattedCurrent: fmtKg(current.latestWeightKg),
      formattedPrevious: fmtKg(previous.latestWeightKg),
      short: fmtKg(current.latestWeightKg),
      delta: weightDeltaMeta(wd, phase),
      details: [
        wd !== null
          ? `Variação no período: ${wd > 0 ? '+' : wd < 0 ? '−' : ''}${fmtDec1(Math.abs(wd))} kg`
          : 'Apenas um registro no período (sem variação)'
      ]
    });
  }

  if (current.selfCareCompletions > 0 || previous.selfCareCompletions > 0) {
    indicators.push({
      id: 'selfcare',
      category: 'selfcare',
      label: 'Rotinas de autocuidado',
      currentValue: current.selfCareCompletions,
      previousValue: previous.selfCareCompletions,
      formattedCurrent: `${current.selfCareCompletions} feitas`,
      formattedPrevious: `${previous.selfCareCompletions} feitas`,
      short: `${current.selfCareCompletions} rotinas feitas`,
      delta: computeDeltaMeta(current.selfCareCompletions, previous.selfCareCompletions, true),
      details: [`Dias com autocuidado: ${current.daysWithSelfCare}/${current.daysCount}`]
    });
  }

  if (current.tasksCompleted > 0 || previous.tasksCompleted > 0) {
    indicators.push({
      id: 'tasks',
      category: 'tasks',
      label: 'Tarefas concluídas',
      currentValue: current.tasksCompleted,
      previousValue: previous.tasksCompleted,
      formattedCurrent: `${current.tasksCompleted}`,
      formattedPrevious: `${previous.tasksCompleted}`,
      short: `${current.tasksCompleted} tarefas`,
      delta: computeDeltaMeta(current.tasksCompleted, previous.tasksCompleted, true),
      details: []
    });
  }

  if (current.financeExpense > 0 || previous.financeExpense > 0) {
    indicators.push({
      id: 'expense',
      category: 'finance',
      label: 'Despesas',
      currentValue: current.financeExpense,
      previousValue: previous.financeExpense,
      formattedCurrent: fmtBRL(current.financeExpense),
      formattedPrevious: fmtBRL(previous.financeExpense),
      short: null,
      delta: computeDeltaMeta(current.financeExpense, previous.financeExpense, false),
      details: [current.financeIncome > 0 ? `Receitas no período: ${fmtBRL(current.financeIncome)}` : null].filter(Boolean)
    });
  }

  if (current.financeIncome > 0 || previous.financeIncome > 0) {
    indicators.push({
      id: 'income',
      category: 'finance',
      label: 'Receitas',
      currentValue: current.financeIncome,
      previousValue: previous.financeIncome,
      formattedCurrent: fmtBRL(current.financeIncome),
      formattedPrevious: fmtBRL(previous.financeIncome),
      short: null,
      delta: computeDeltaMeta(current.financeIncome, previous.financeIncome, true),
      details: [current.financeExpense > 0 ? `Despesas no período: ${fmtBRL(current.financeExpense)}` : null].filter(Boolean)
    });
  }

  // Indicadores com dado no período atual primeiro; dentro disso, ordem de prioridade.
  const rank = (ind) => {
    const idx = INDICATOR_PRIORITY.indexOf(ind.id);
    const base = idx === -1 ? INDICATOR_PRIORITY.length : idx;
    return (typeof ind.currentValue === 'number' ? 0 : 100) + base;
  };
  indicators.sort((a, b) => rank(a) - rank(b));

  // Recordes: só o que é recorde de verdade.
  const highlights = [];
  if (current.maxSingleWorkoutVolumeKg > 0) {
    highlights.push({
      id: 'hl-vol',
      label: 'Maior treino do período',
      value: `${fmtInt(current.maxSingleWorkoutVolumeKg)} kg`
    });
  }
  if (current.maxDaySteps > 0) {
    highlights.push({
      id: 'hl-steps',
      label: 'Melhor dia de passos',
      value: `${fmtInt(current.maxDaySteps)} passos`
    });
  }
  const workoutStreak = computeWorkoutStreak(state, todayKey);
  if (workoutStreak >= 2) {
    highlights.push({
      id: 'hl-streak',
      label: 'Treinando em sequência',
      value: `${workoutStreak} dias seguidos`
    });
  }
  const periodKeySet = new Set(currentKeys);
  const milestonesInPeriod = (Array.isArray(state?.diaryEntries) ? state.diaryEntries : []).filter(
    (en) => en && en.isMilestone && periodKeySet.has(extractDateKeyFromAny(en, ''))
  ).length;
  if (milestonesInPeriod > 0) {
    highlights.push({
      id: 'hl-diary',
      label: 'Marcos no diário',
      value: `${milestonesInPeriod} ${milestonesInPeriod === 1 ? 'marco' : 'marcos'}`
    });
  }

  const { headline, headlineTone } = buildHeadline(indicators);
  const facts = indicators
    .filter((ind) => ind.short && typeof ind.currentValue === 'number' && ind.currentValue > 0)
    .slice(0, 3)
    .map((ind) => ind.short);

  return {
    mode: normalizedMode,
    modeLabel,
    compareLabel,
    periodLabel: formatRangeLabel(currentKeys, modeLabel),
    previousPeriodLabel: formatRangeLabel(previousKeys, 'Período anterior'),
    isSunday: baseDay.getDay() === 0,
    todayExcluded: current.todayExcluded,
    current,
    previous,
    indicators,
    highlights: highlights.slice(0, 4),
    headline,
    headlineTone,
    facts
  };
};

export const buildWeeklySummaryComparison = (state, nowDate = new Date()) => {
  return buildSmartSummaryByMode(state, '7d', nowDate);
};
