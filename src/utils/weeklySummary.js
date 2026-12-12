import { formatIsoDateKey, parseLocalDateKey } from './dates.js';

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export const buildDateKeyRange = (endDateObj, daysCount = 7) => {
  const keys = [];
  const base = new Date(endDateObj.getFullYear(), endDateObj.getMonth(), endDateObj.getDate());
  for (let offset = daysCount - 1; offset >= 0; offset--) {
    const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() - offset);
    keys.push(formatIsoDateKey(d.getFullYear(), d.getMonth(), d.getDate()));
  }
  return keys;
};

const buildCalendarWeekKeys = (anchorDateObj, weekOffset = 0) => {
  const base = new Date(
    anchorDateObj.getFullYear(),
    anchorDateObj.getMonth(),
    anchorDateObj.getDate() + weekOffset * 7
  );
  // Segunda = 0 ... Domingo = 6
  const mondayOffset = (base.getDay() + 6) % 7;
  const monday = new Date(base.getFullYear(), base.getMonth(), base.getDate() - mondayOffset);
  const keys = [];
  for (let i = 0; i < 7; i += 1) {
    const d = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i);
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

const averageOfNumbers = (arr) => {
  const valid = arr.filter((n) => typeof n === 'number' && Number.isFinite(n) && n > 0);
  if (valid.length === 0) return null;
  return valid.reduce((acc, v) => acc + v, 0) / valid.length;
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
    return { diff: 0, pct: 0, direction: 'flat', favorable: true };
  }
  const direction = diff > 0 ? 'up' : 'down';
  const pct = prevVal !== 0 ? Math.round(((curVal - prevVal) / Math.abs(prevVal)) * 1000) / 10 : null;
  const favorable = higherIsBetter ? diff > 0 : diff < 0;
  return { diff, pct, direction, favorable };
};

const summarizePeriod = (state, dateKeys) => {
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

  const calorieVals = [];
  const waterVals = [];
  const stepVals = [];
  const sleepHoursVals = [];
  let maxDaySteps = 0;

  dateKeys.forEach((dk) => {
    const dtEntry = dayTotals[dk];
    if (dtEntry && typeof dtEntry === 'object') {
      const kcal = Number(dtEntry.kcal || dtEntry.calories || 0);
      if (kcal > 0) {
        calorieVals.push(kcal);
        activeDaySet.add(dk);
      }
      const water = Number(dtEntry.waterMl || 0);
      if (water > 0) {
        waterVals.push(water);
        activeDaySet.add(dk);
      }
    }
    const stEntry = stepsHistory[dk];
    const stVal = typeof stEntry === 'number' ? stEntry : Number(stEntry?.steps || 0);
    if (stVal > 0) {
      stepVals.push(stVal);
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
    const doneDk = extractDateKeyFromAny(td, '');
    if (doneDk && keySet.has(doneDk)) {
      tasksCompleted += 1;
      activeDaySet.add(doneDk);
    }
  });

  let financeIncome = 0;
  let financeExpense = 0;
  let financeCount = 0;
  finEntries.forEach((fe) => {
    if (!fe) return;
    const dk = extractDateKeyFromAny(fe, '');
    if (dk && keySet.has(dk)) {
      financeCount += 1;
      const amt = Number(fe.amount || 0);
      if (fe.kind === 'income' || amt > 0) {
        financeIncome += Math.abs(amt);
      } else {
        financeExpense += Math.abs(amt);
      }
    }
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

  const totalSteps = stepVals.reduce((acc, v) => acc + v, 0);
  const estimatedDistanceKm = totalSteps > 0 ? Math.round(((totalSteps * 0.72) / 1000) * 10) / 10 : null;
  const bestStreakDays = computeMaxConsecutiveDays(dateKeys, activeDaySet);

  return {
    daysCount: dateKeys.length,
    activeDaysCount: activeDaySet.size,
    bestStreakDays,
    workoutsCount: strengthSessions + cardioSessions,
    strengthSessions,
    cardioSessions,
    strengthVolumeKg: Math.round(strengthVolumeKg),
    maxSingleWorkoutVolumeKg: Math.round(maxSingleWorkoutVolumeKg),
    cardioMinutes: Math.round(cardioMinutes),
    daysWithCalories: calorieVals.length,
    daysWithWater: waterVals.length,
    daysWithSteps: stepVals.length,
    daysWithSleep: sleepHoursVals.length,
    daysWithSelfCare,
    selfCareCompletions,
    tasksCompleted,
    financeCount,
    financeIncome: Math.round(financeIncome * 100) / 100,
    financeExpense: Math.round(financeExpense * 100) / 100,
    avgCalories: averageOfNumbers(calorieVals),
    avgWaterMl: averageOfNumbers(waterVals),
    avgSteps: averageOfNumbers(stepVals),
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

export const buildSmartSummaryByMode = (state, mode = '7d', nowDate = new Date()) => {
  const baseDay = new Date(nowDate.getFullYear(), nowDate.getMonth(), nowDate.getDate());

  let currentKeys = [];
  let previousKeys = [];
  let modeLabel = 'Últimos 7 dias';
  let compareLabel = 'vs. 7d anteriores';

  if (mode === 'week') {
    currentKeys = buildCalendarWeekKeys(baseDay, 0);
    previousKeys = buildCalendarWeekKeys(baseDay, -1);
    modeLabel = 'Semana atual';
    compareLabel = 'vs. semana anterior';
  } else if (mode === '30d') {
    currentKeys = buildDateKeyRange(baseDay, 30);
    const prevEnd = new Date(baseDay.getFullYear(), baseDay.getMonth(), baseDay.getDate() - 30);
    previousKeys = buildDateKeyRange(prevEnd, 30);
    modeLabel = 'Últimos 30 dias';
    compareLabel = 'vs. 30d anteriores';
  } else {
    currentKeys = buildDateKeyRange(baseDay, 7);
    const prevEnd = new Date(baseDay.getFullYear(), baseDay.getMonth(), baseDay.getDate() - 7);
    previousKeys = buildDateKeyRange(prevEnd, 7);
    modeLabel = 'Últimos 7 dias';
    compareLabel = 'vs. 7d anteriores';
  }

  const current = summarizePeriod(state, currentKeys);
  const previous = summarizePeriod(state, previousKeys);

  const indicators = [];

  if (current.workoutsCount > 0 || previous.workoutsCount > 0) {
    indicators.push({
      id: 'workouts',
      category: 'workout',
      label: 'Treinos (força + cárdio)',
      currentValue: current.workoutsCount,
      previousValue: previous.workoutsCount,
      formattedCurrent: `${current.workoutsCount} (${current.strengthSessions} força • ${current.cardioSessions} cárdio)`,
      formattedPrevious: `${previous.workoutsCount} (${previous.strengthSessions} força • ${previous.cardioSessions} cárdio)`,
      unit: 'sessões',
      delta: computeDeltaMeta(current.workoutsCount, previous.workoutsCount, true),
      details: [
        `Força atual: ${current.strengthSessions} • Cárdio atual: ${current.cardioSessions}`,
        current.strengthVolumeKg > 0 ? `Volume total atual: ${Math.round(current.strengthVolumeKg).toLocaleString('pt-BR')} kg` : null,
        current.cardioMinutes > 0 ? `Tempo de cárdio atual: ${current.cardioMinutes} min` : null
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
      formattedCurrent: `${Math.round(current.strengthVolumeKg).toLocaleString('pt-BR')} kg`,
      formattedPrevious: `${Math.round(previous.strengthVolumeKg).toLocaleString('pt-BR')} kg`,
      unit: 'kg',
      delta: computeDeltaMeta(current.strengthVolumeKg, previous.strengthVolumeKg, true),
      details: [
        current.maxSingleWorkoutVolumeKg > 0
          ? `Maior sessão no período: ${Math.round(current.maxSingleWorkoutVolumeKg).toLocaleString('pt-BR')} kg`
          : null,
        previous.strengthVolumeKg > 0
          ? `Período anterior: ${Math.round(previous.strengthVolumeKg).toLocaleString('pt-BR')} kg`
          : null
      ].filter(Boolean)
    });
  }

  if (current.avgCalories !== null || previous.avgCalories !== null) {
    indicators.push({
      id: 'calories',
      category: 'nutrition',
      label: 'Média de calorias',
      currentValue: current.avgCalories,
      previousValue: previous.avgCalories,
      formattedCurrent: current.avgCalories !== null ? `${Math.round(current.avgCalories).toLocaleString('pt-BR')} kcal/dia` : 'Sem registros',
      formattedPrevious: previous.avgCalories !== null ? `${Math.round(previous.avgCalories).toLocaleString('pt-BR')} kcal/dia` : 'Sem registros',
      unit: 'kcal/dia',
      delta: computeDeltaMeta(current.avgCalories, previous.avgCalories, true),
      details: [
        current.daysWithCalories > 0 ? `Dias registrados no período: ${current.daysWithCalories}/${current.daysCount}` : 'Sem dias registrados no período',
        previous.daysWithCalories > 0 ? `Período anterior: ${previous.daysWithCalories}/${previous.daysCount} dias` : null
      ].filter(Boolean)
    });
  }

  if (current.avgWaterMl !== null || previous.avgWaterMl !== null) {
    indicators.push({
      id: 'water',
      category: 'hydration',
      label: 'Média de hidratação',
      currentValue: current.avgWaterMl,
      previousValue: previous.avgWaterMl,
      formattedCurrent: current.avgWaterMl !== null ? `${Math.round(current.avgWaterMl).toLocaleString('pt-BR')} ml/dia` : 'Sem registros',
      formattedPrevious: previous.avgWaterMl !== null ? `${Math.round(previous.avgWaterMl).toLocaleString('pt-BR')} ml/dia` : 'Sem registros',
      unit: 'ml/dia',
      delta: computeDeltaMeta(current.avgWaterMl, previous.avgWaterMl, true),
      details: [
        current.daysWithWater > 0 ? `Dias com hidratação: ${current.daysWithWater}/${current.daysCount}` : 'Sem registros no período',
        previous.daysWithWater > 0 ? `Período anterior: ${previous.daysWithWater}/${previous.daysCount} dias` : null
      ].filter(Boolean)
    });
  }

  if (current.avgSleepHours !== null || previous.avgSleepHours !== null) {
    const fmtH = (v) => (typeof v === 'number' ? `${v.toFixed(1).replace('.', ',')} h/noite` : 'Sem registros');
    indicators.push({
      id: 'sleep',
      category: 'sleep',
      label: 'Média de sono',
      currentValue: current.avgSleepHours,
      previousValue: previous.avgSleepHours,
      formattedCurrent: fmtH(current.avgSleepHours),
      formattedPrevious: fmtH(previous.avgSleepHours),
      unit: 'h/noite',
      delta: computeDeltaMeta(current.avgSleepHours, previous.avgSleepHours, true),
      details: [
        current.daysWithSleep > 0 ? `Noites registradas no período: ${current.daysWithSleep}/${current.daysCount}` : 'Sem noites registradas no período',
        previous.daysWithSleep > 0 ? `Período anterior: ${previous.daysWithSleep}/${previous.daysCount} noites` : null
      ].filter(Boolean)
    });
  }

  if (current.avgSteps !== null || previous.avgSteps !== null) {
    indicators.push({
      id: 'steps',
      category: 'steps',
      label: 'Atividade diária (passos)',
      currentValue: current.avgSteps,
      previousValue: previous.avgSteps,
      formattedCurrent: current.avgSteps !== null ? `${Math.round(current.avgSteps).toLocaleString('pt-BR')}/dia` : 'Sem registros',
      formattedPrevious: previous.avgSteps !== null ? `${Math.round(previous.avgSteps).toLocaleString('pt-BR')}/dia` : 'Sem registros',
      unit: 'passos/dia',
      delta: computeDeltaMeta(current.avgSteps, previous.avgSteps, true),
      details: [
        current.estimatedDistanceKm !== null ? `Distância estimada no período: ${String(current.estimatedDistanceKm).replace('.', ',')} km` : null,
        current.maxDaySteps > 0 ? `Maior marca diária no período: ${current.maxDaySteps.toLocaleString('pt-BR')} passos` : null,
        current.daysWithSteps > 0 ? `Dias com passos: ${current.daysWithSteps}/${current.daysCount}` : null
      ].filter(Boolean)
    });
  }

  if (current.weightDeltaKg !== null || previous.weightDeltaKg !== null) {
    const fmtW = (d) =>
      d === null
        ? 'Sem variação'
        : d === 0
          ? '0,0 kg'
          : `${d > 0 ? '+' : '−'}${Math.abs(d).toFixed(1).replace('.', ',')} kg`;
    indicators.push({
      id: 'weight',
      category: 'body',
      label: 'Variação de peso',
      currentValue: current.weightDeltaKg,
      previousValue: previous.weightDeltaKg,
      formattedCurrent: fmtW(current.weightDeltaKg),
      formattedPrevious: fmtW(previous.weightDeltaKg),
      unit: 'kg',
      delta: computeDeltaMeta(current.weightDeltaKg, previous.weightDeltaKg, false),
      details: [
        current.latestWeightKg !== null ? `Último peso no período: ${String(current.latestWeightKg).replace('.', ',')} kg` : null
      ].filter(Boolean)
    });
  }

  if (current.selfCareCompletions > 0 || previous.selfCareCompletions > 0) {
    indicators.push({
      id: 'selfcare',
      category: 'selfcare',
      label: 'Autocuidado e rotinas',
      currentValue: current.selfCareCompletions,
      previousValue: previous.selfCareCompletions,
      formattedCurrent: `${current.selfCareCompletions} concluídos`,
      formattedPrevious: `${previous.selfCareCompletions} concluídos`,
      unit: 'conclusões',
      delta: computeDeltaMeta(current.selfCareCompletions, previous.selfCareCompletions, true),
      details: [
        `Dias com autocuidado no período: ${current.daysWithSelfCare}/${current.daysCount}`,
        `Período anterior: ${previous.selfCareCompletions} concluídos`
      ]
    });
  }

  if (current.tasksCompleted > 0 || previous.tasksCompleted > 0) {
    indicators.push({
      id: 'tasks',
      category: 'tasks',
      label: 'Tarefas concluídas',
      currentValue: current.tasksCompleted,
      previousValue: previous.tasksCompleted,
      formattedCurrent: `${current.tasksCompleted} concluídas`,
      formattedPrevious: `${previous.tasksCompleted} concluídas`,
      unit: 'tarefas',
      delta: computeDeltaMeta(current.tasksCompleted, previous.tasksCompleted, true),
      details: [
        `Período anterior: ${previous.tasksCompleted} tarefas concluídas`
      ]
    });
  }

  if (current.financeExpense > 0 || previous.financeExpense > 0) {
    const fmtBRL = (v) => `R$ ${Number(v || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    indicators.push({
      id: 'expense',
      category: 'finance',
      label: 'Despesas registradas',
      currentValue: current.financeExpense,
      previousValue: previous.financeExpense,
      formattedCurrent: fmtBRL(current.financeExpense),
      formattedPrevious: fmtBRL(previous.financeExpense),
      unit: 'R$',
      delta: computeDeltaMeta(current.financeExpense, previous.financeExpense, false),
      details: [
        current.financeIncome > 0 ? `Receitas no período: ${fmtBRL(current.financeIncome)}` : null
      ].filter(Boolean)
    });
  }

  if (current.financeIncome > 0 || previous.financeIncome > 0) {
    const fmtBRL = (v) => `R$ ${Number(v || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    indicators.push({
      id: 'income',
      category: 'finance',
      label: 'Receitas registradas',
      currentValue: current.financeIncome,
      previousValue: previous.financeIncome,
      formattedCurrent: fmtBRL(current.financeIncome),
      formattedPrevious: fmtBRL(previous.financeIncome),
      unit: 'R$',
      delta: computeDeltaMeta(current.financeIncome, previous.financeIncome, true),
      details: [
        current.financeExpense > 0 ? `Despesas no período: ${fmtBRL(current.financeExpense)}` : null
      ].filter(Boolean)
    });
  }

  // Recordes e destaques estritamente baseados nos dados reais
  const highlights = [];
  if (current.workoutsCount > 0) {
    highlights.push({
      id: 'hl-workouts',
      label: 'Quantidade de treinos',
      value: `${current.workoutsCount} ${current.workoutsCount === 1 ? 'sessão' : 'sessões'}`
    });
  }
  if (current.maxSingleWorkoutVolumeKg > 0) {
    highlights.push({
      id: 'hl-vol',
      label: 'Maior volume de treino',
      value: `${Math.round(current.maxSingleWorkoutVolumeKg).toLocaleString('pt-BR')} kg`
    });
  }
  if (current.maxDaySteps > 0) {
    highlights.push({
      id: 'hl-steps',
      label: 'Melhor marca de atividade',
      value: `${Math.round(current.maxDaySteps).toLocaleString('pt-BR')} passos`
    });
  }
  if (current.estimatedDistanceKm !== null && current.estimatedDistanceKm > 0) {
    highlights.push({
      id: 'hl-dist',
      label: 'Distância estimada no período',
      value: `${String(current.estimatedDistanceKm).replace('.', ',')} km`
    });
  }
  if (current.bestStreakDays > 0) {
    highlights.push({
      id: 'hl-period-streak',
      label: 'Melhor sequência no período',
      value: `${current.bestStreakDays} ${current.bestStreakDays === 1 ? 'dia' : 'dias'}`
    });
  }
  const streakVal = Number(state?.streak || 0);
  if (streakVal > 0) {
    highlights.push({
      id: 'hl-streak',
      label: 'Sequência geral registrada',
      value: `${streakVal} ${streakVal === 1 ? 'dia' : 'dias'}`
    });
  }
  const diaryCount = Array.isArray(state?.diaryEntries) ? state.diaryEntries.length : 0;
  if (diaryCount > 0) {
    highlights.push({
      id: 'hl-diary',
      label: 'Marcos no diário',
      value: `${diaryCount} ${diaryCount === 1 ? 'registro' : 'registros'}`
    });
  }

  // Tendências / evolução factuais a partir das comparações calculadas
  const trends = indicators
    .filter((ind) => ind.delta && (ind.delta.direction === 'up' || ind.delta.direction === 'down'))
    .map((ind) => {
      const pctText =
        typeof ind.delta.pct === 'number' && ind.delta.pct !== 0
          ? ` (${ind.delta.pct > 0 ? '+' : ''}${String(ind.delta.pct).replace('.', ',')}%)`
          : '';
      return {
        id: 'tr-' + ind.id,
        label: ind.label,
        direction: ind.delta.direction,
        favorable: ind.delta.favorable,
        summary:
          ind.delta.direction === 'up'
            ? `Aumento em relação ao período anterior${pctText}`
            : `Redução em relação ao período anterior${pctText}`
      };
    });

  return {
    mode,
    modeLabel,
    compareLabel,
    periodLabel: formatRangeLabel(currentKeys, modeLabel),
    previousPeriodLabel: formatRangeLabel(previousKeys, 'Período anterior'),
    isSunday: baseDay.getDay() === 0,
    current,
    previous,
    indicators,
    highlights,
    trends
  };
};

export const buildWeeklySummaryComparison = (state, nowDate = new Date()) => {
  return buildSmartSummaryByMode(state, '7d', nowDate);
};
