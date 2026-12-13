import { getTodayKey, parseLocalDateKey } from './dates.js';

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const toDateKey = (raw) => {
  if (typeof raw === 'string' && DATE_RE.test(raw)) return raw;
  if (typeof raw === 'number' && Number.isFinite(raw) && raw > 0) {
    const dt = new Date(raw);
    if (!Number.isNaN(dt.getTime())) {
      return getTodayKey(dt);
    }
  }
  if (typeof raw === 'string' && raw.trim()) {
    const dt = new Date(raw);
    if (!Number.isNaN(dt.getTime())) {
      return getTodayKey(dt);
    }
  }
  return '';
};

const getSleepHours = (log) => {
  if (!log || typeof log !== 'object') return null;
  if (typeof log.hours === 'number' && Number.isFinite(log.hours) && log.hours > 0) return log.hours;
  if (typeof log.durationHours === 'number' && Number.isFinite(log.durationHours) && log.durationHours > 0) {
    return log.durationHours;
  }
  if (typeof log.durationMinutes === 'number' && Number.isFinite(log.durationMinutes) && log.durationMinutes > 0) {
    return Math.round((log.durationMinutes / 60) * 10) / 10;
  }
  return null;
};

const getYesterdayKey = (todayKey) => {
  const dt = parseLocalDateKey(todayKey) || new Date();
  const prev = new Date(dt.getFullYear(), dt.getMonth(), dt.getDate() - 1);
  return getTodayKey(prev);
};

/**
 * Calcula a prontidão do dia exigindo histórico mínimo de dados.
 * Quando não há base suficiente, retorna status 'insufficient' ("Dados insuficientes")
 * sem inventar pontuações ou recomendações.
 */
export const evaluateDailyReadiness = (state = {}, options = {}) => {
  const todayKey = options.todayKey || getTodayKey();
  const yesterdayKey = getYesterdayKey(todayKey);

  const sleepLogs = Array.isArray(state.sleepTracker?.logs) ? state.sleepTracker.logs : [];
  const validSleepLogs = sleepLogs.filter((l) => getSleepHours(l) !== null);

  const workoutLogs = Array.isArray(state.workoutLogs) ? state.workoutLogs : [];
  const weightEntries = Array.isArray(state.weightLog) ? state.weightLog : [];
  const weightDatesCount = new Set(
    weightEntries.map((w) => toDateKey(w?.dateKey || w?.date || w?.createdAt)).filter(Boolean)
  ).size;

  const waterLogs = Array.isArray(state.waterLogs) ? state.waterLogs : [];
  const waterGoal = Math.max(500, Number(state.waterGoal) || 2400);
  const todayWaterMl = waterLogs
    .filter((w) => (w?.dateKey || todayKey) === todayKey)
    .reduce((acc, item) => acc + Math.max(0, Number(item?.ml ?? item?.amountMl ?? 0) || 0), 0);
  const hydrationRatio = todayWaterMl / waterGoal;

  // Exige base mínima de recuperação/histórico (ex.: pelo menos 7 dias com registo de sono/peso/treino)
  const distinctDays = new Set([
    ...validSleepLogs.map((s) => toDateKey(s?.dateKey || s?.date)).filter(Boolean),
    ...workoutLogs.map((w) => toDateKey(w?.dateKey || w?.date || w?.id)).filter(Boolean),
    ...weightEntries.map((w) => toDateKey(w?.dateKey || w?.date || w?.createdAt)).filter(Boolean)
  ]);

  if (validSleepLogs.length < 3 || distinctDays.size < 7) {
    return {
      status: 'insufficient',
      label: 'Dados insuficientes',
      badgeTone: 'zinc',
      summary: 'Mínimo de 7 dias de histórico e 3 registos de sono para calcular a prontidão.',
      signals: {
        sleepDays: validSleepLogs.length,
        historyDays: distinctDays.size,
        weightDays: weightDatesCount,
        hydrationPct: Math.min(100, Math.round(hydrationRatio * 100))
      }
    };
  }

  let score = 70;
  const reasons = [];

  // 1. Sono recente
  const sleepTarget = Math.max(5, Number(state.sleepTracker?.targetHours) || 8);
  const latestSleep = validSleepLogs[validSleepLogs.length - 1];
  const lastSleepHrs = getSleepHours(latestSleep) || 0;
  if (lastSleepHrs >= sleepTarget * 0.9) {
    score += 12;
    reasons.push(`sono ${String(lastSleepHrs).replace('.', ',')}h`);
  } else if (lastSleepHrs < sleepTarget * 0.72) {
    score -= 22;
    reasons.push(`sono curto (${String(lastSleepHrs).replace('.', ',')}h)`);
  } else {
    reasons.push(`sono ${String(lastSleepHrs).replace('.', ',')}h`);
  }

  // 2. Volume do treino de ontem / recente
  const yesterdayWorkouts = workoutLogs.filter(
    (w) => toDateKey(w?.dateKey || w?.date || w?.id) === yesterdayKey
  );
  const yesterdayVolume = yesterdayWorkouts.reduce(
    (acc, w) => acc + (Number(w?.totalVolumeKg) || 0),
    0
  );
  if (yesterdayVolume >= 8000) {
    score -= 14;
    reasons.push('alto volume ontem');
  } else if (yesterdayWorkouts.length > 0) {
    score -= 6;
    reasons.push('treino ontem');
  }

  // 3. Hidratação do dia
  if (hydrationRatio >= 0.5) {
    score += 8;
  } else if (todayWaterMl === 0) {
    score -= 8;
    reasons.push('sem água hoje');
  }

  // 4. Tendência de peso (apenas quando há >= 14 dias de registo de peso)
  if (weightDatesCount >= 14) {
    const sortedWeights = [...weightEntries]
      .map((w) => ({
        dk: toDateKey(w?.dateKey || w?.date || w?.createdAt),
        kg: Number(w?.weight ?? w?.kg ?? w?.value)
      }))
      .filter((x) => x.dk && Number.isFinite(x.kg) && x.kg > 0)
      .sort((a, b) => a.dk.localeCompare(b.dk));

    if (sortedWeights.length >= 14) {
      const recentAvg =
        sortedWeights.slice(-5).reduce((a, b) => a + b.kg, 0) / 5;
      const earlierAvg =
        sortedWeights.slice(-14, -9).reduce((a, b) => a + b.kg, 0) / 5;
      const deltaKg = Math.round((recentAvg - earlierAvg) * 10) / 10;
      if (Math.abs(deltaKg) >= 1.5) {
        score -= 8;
        reasons.push(`variação de peso ${deltaKg > 0 ? '+' : ''}${String(deltaKg).replace('.', ',')} kg`);
      }
    }
  }

  const clampedScore = Math.max(0, Math.min(100, Math.round(score)));
  const reasonText = reasons.length > 0 ? reasons.slice(0, 2).join(' • ') : 'indicadores equilibrados';

  if (clampedScore >= 75) {
    return {
      status: 'heavy',
      label: 'Treino pesado',
      score: clampedScore,
      badgeTone: 'emerald',
      summary: `Prontidão ${clampedScore}% • ${reasonText}. Boa margem para buscar progressão.`,
      signals: {
        sleepDays: validSleepLogs.length,
        historyDays: distinctDays.size,
        weightDays: weightDatesCount,
        hydrationPct: Math.min(100, Math.round(hydrationRatio * 100))
      }
    };
  }

  if (clampedScore >= 50) {
    return {
      status: 'light',
      label: 'Treino leve',
      score: clampedScore,
      badgeTone: 'amber',
      summary: `Prontidão ${clampedScore}% • ${reasonText}. Priorize execução limpa e controle de fadiga.`,
      signals: {
        sleepDays: validSleepLogs.length,
        historyDays: distinctDays.size,
        weightDays: weightDatesCount,
        hydrationPct: Math.min(100, Math.round(hydrationRatio * 100))
      }
    };
  }

  return {
    status: 'rest',
    label: 'Descanso',
    score: clampedScore,
    badgeTone: 'rose',
    summary: `Prontidão ${clampedScore}% • ${reasonText}. Considere recuperação ativa ou descanso.`,
    signals: {
      sleepDays: validSleepLogs.length,
      historyDays: distinctDays.size,
      weightDays: weightDatesCount,
      hydrationPct: Math.min(100, Math.round(hydrationRatio * 100))
    }
  };
};
