import { randSuffix } from '../ids.js';
import { evaluateHoldProgression, isIS, isoFields, DEFAULT_HOLD_SEC } from './isometry.js';
import { WORKOUT_ROUTINE_CATEGORIES } from '../data/constants.js';

export const buildDefaultSetsFromConfig = (weight = 20, reps = 10, warmupSets = 1, workingSets = 1, rir = 0) => {
  const baseW = Math.max(0, Number(weight) || 0);
  const baseR = Math.max(1, Number(reps) || 10);
  const aqCount = Math.max(0, Math.min(6, Number(warmupSets) || 0));
  const svCount = Math.max(1, Math.min(10, Number(workingSets) || 1));
  const targetRir = Math.max(0, Math.min(5, Number(rir) || 0));
  const sets = [];
  for (let i = 0; i < aqCount; i++) {
    sets.push({
      id: 's-' + Date.now() + '-' + randSuffix(6) + '-aq-' + i,
      type: 'AQ',
      weight: Math.max(5, Math.round(baseW * 0.6)),
      reps: 12,
      rir: 3,
      done: false
    });
  }
  for (let j = 0; j < svCount; j++) {
    sets.push({
      id: 's-' + Date.now() + '-' + randSuffix(6) + '-sv-' + j,
      type: 'SV',
      weight: baseW,
      reps: baseR,
      rir: targetRir,
      done: false
    });
  }
  return sets;
};

export const SET_TYPES = ['AQ', 'SV', 'F', 'IS'];
export const MAX_DEFAULT_SETS = 12;

/** Normaliza uma lista de tipos de série (AQ/SV/F). Vazio vira [] (quem chama decide o padrão). */
export const normalizeSetTypes = (list) =>
  (Array.isArray(list) ? list : [])
    .map((t) => (t && typeof t === 'object' ? t.type : t))
    .filter((t) => SET_TYPES.includes(t))
    .slice(0, MAX_DEFAULT_SETS);

/** Séries padrão de um exercício salvo: usa a lista nova (defaultSets) ou deriva dos contadores antigos AQ/SV. */
export const getSavedExerciseSetTypes = (ex) => {
  const fromList = normalizeSetTypes(ex?.defaultSets);
  if (fromList.length > 0) return fromList;
  const aq = ex?.defaultWarmupSets !== undefined ? Number(ex.defaultWarmupSets) : 1;
  const sv = ex?.defaultWorkingSets !== undefined ? Number(ex.defaultWorkingSets) : 1;
  return [
    ...Array(Math.max(0, Math.min(6, aq || 0))).fill('AQ'),
    ...Array(Math.max(1, Math.min(10, sv || 1))).fill('SV')
  ];
};

/** Contadores legados (AQ / SV+F) a partir da lista de tipos, para manter compatibilidade com dados antigos. */
export const legacyCountsFromSetTypes = (types) => {
  const list = normalizeSetTypes(types);
  return {
    defaultWarmupSets: list.filter((t) => t === 'AQ').length,
    defaultWorkingSets: Math.max(1, list.filter((t) => t !== 'AQ').length)
  };
};

/** Monta as séries de um treino a partir de uma lista de tipos (AQ aquece, SV trabalha, F vai à falha). */
export const buildSetsFromTypes = (weight = 20, reps = 10, types = ['AQ', 'SV'], rir = 0) => {
  const baseW = Math.max(0, Number(weight) || 0);
  const baseR = Math.max(1, Number(reps) || 10);
  const targetRir = Math.max(0, Math.min(5, Number(rir) || 0));
  const list = normalizeSetTypes(types);
  return (list.length ? list : ['SV']).map((type, i) => ({
    id: 's-' + Date.now() + '-' + randSuffix(6) + '-' + type.toLowerCase() + '-' + i,
    type,
    weight: type === 'AQ' ? Math.max(baseW > 0 ? 5 : 0, Math.round(baseW * 0.6)) : baseW,
    reps: type === 'AQ' ? 12 : baseR,
    rir: type === 'AQ' ? 3 : type === 'F' ? 0 : type === 'IS' ? 1 : targetRir,
    ...(type === 'IS' ? { seconds: DEFAULT_HOLD_SEC, preIso: { weight: baseW, reps: baseR, rir: targetRir } } : {}),
    done: false
  }));
};

export const buildSetsFromSavedExercise = (ex) =>
  buildSetsFromTypes(
    Number(ex?.defaultWeight) || 20,
    Number(ex?.defaultReps) || 10,
    getSavedExerciseSetTypes(ex),
    ex?.defaultRir !== undefined ? Number(ex.defaultRir) : 0
  );

export const createExerciseItem = (name, muscle = 'Geral', weight = 20, reps = 10, customSets = null) => ({
  id: 'ex-' + Date.now() + '-' + randSuffix(6),
  name,
  muscle,
  sets:
    Array.isArray(customSets) && customSets.length > 0
      ? customSets.map((s, idx) => ({
          id: 's-' + Date.now() + '-' + randSuffix(6) + '-' + idx,
          type: SET_TYPES.includes(s.type) ? s.type : 'SV',
          weight: Number(s.weight ?? weight) || 0,
          reps: Number(s.reps ?? reps) || 10,
          rir: Number(s.rir ?? (s.type === 'AQ' ? 3 : 0)) || 0,
          done: false,
          ...isoFields(s)
        }))
      : buildDefaultSetsFromConfig(weight, reps, 1, 1, 0)
});

export const normalizeWorkoutRoutineCategory = (val) => {
  if (val === 'calisthenics' || val === 'hybrid' || val === 'gym') return val;
  return 'gym';
};

export const getWorkoutRoutineCategoryMeta = (val) => {
  const norm = normalizeWorkoutRoutineCategory(val);
  return (
    WORKOUT_ROUTINE_CATEGORIES.find((c) => c.id === norm) || WORKOUT_ROUTINE_CATEGORIES[0]
  );
};

export const estimateOneRepMaxEpley = (weight = 0, reps = 0) => {
  const w = Math.max(0, Number(weight) || 0);
  const r = Math.max(0, Math.round(Number(reps) || 0));
  if (w <= 0 || r <= 0) return 0;
  if (r === 1) return Math.round(w * 10) / 10;
  const clampedReps = Math.min(r, 30);
  return Math.round(w * (1 + clampedReps / 30) * 10) / 10;
};

export const computeSetVolumeKg = (weight = 0, reps = 0) => {
  const w = Math.max(0, Number(weight) || 0);
  const r = Math.max(0, Number(reps) || 0);
  return Math.round(w * r * 10) / 10;
};

const roundToStep = (val, step = 1) => {
  const n = Number(val);
  if (!Number.isFinite(n) || n <= 0) return 0;
  return Math.round(n / step) * step;
};

/**
 * Sugere próxima carga, identifica se houve PR recente e avalia necessidade de deload
 * usando estimativa de 1RM (Epley) e histórico de sessões/volume.
 */
export const evaluateExerciseProgression = (entry = {}, workoutLogs = []) => {
  if (!entry?.sessions?.length && entry?.isoSessions?.length) return evaluateHoldProgression(entry);
  const sessions = Array.isArray(entry?.sessions) ? entry.sessions : [];
  const sets = Array.isArray(entry?.sets) ? entry.sets : [];

  const workingWeights = sets
    .filter((s) => s && s.type !== 'AQ' && Number(s.weight) > 0)
    .map((s) => Number(s.weight));

  const sessionWeights = sessions
    .map((s) => Number(s?.weightKg ?? s?.weight ?? 0))
    .filter((w) => Number.isFinite(w) && w > 0);

  const lastWeight =
    sessionWeights.length > 0
      ? sessionWeights[sessionWeights.length - 1]
      : workingWeights.length > 0
      ? workingWeights[workingWeights.length - 1]
      : 0;

  const best1RM = Math.max(
    Number(entry?.best1RM || 0),
    Number(entry?.bestScore || 0),
    ...sessions.map((s) => Number(s?.est1RM || 0)),
    ...sets
      .filter((s) => s && s.type !== 'AQ')
      .map((s) => estimateOneRepMaxEpley(s?.weight, s?.reps))
  );

  const recentSession1RMs = sessions
    .slice(-4)
    .map((s) => Number(s?.est1RM || 0))
    .filter((v) => v > 0);

  const hasRecentPR =
    sessions.some((s) => Boolean(s?.isPR)) ||
    (recentSession1RMs.length >= 2 &&
      best1RM > 0 &&
      recentSession1RMs[recentSession1RMs.length - 1] >= best1RM);

  // Avalia estagnação de volume nas últimas 3 sessões ou logs de treino
  const recentVolumes =
    sessions.length >= 3
      ? sessions.slice(-3).map((s) => Number(s?.volumeKg || 0)).filter((v) => v > 0)
      : Array.isArray(workoutLogs)
      ? workoutLogs
          .slice(0, 3)
          .map((w) => Number(w?.totalVolumeKg || 0))
          .filter((v) => v > 0)
      : [];

  let deloadSuggested = false;
  if (recentVolumes.length >= 3) {
    const maxV = Math.max(...recentVolumes);
    const minV = Math.min(...recentVolumes);
    const spreadRatio = maxV > 0 ? (maxV - minV) / maxV : 0;
    if (spreadRatio <= 0.03) {
      deloadSuggested = true;
    }
  }

  let suggestedWeightKg = null;
  let progressionNote = 'Registe mais sessões para calcular progressão.';

  if (lastWeight > 0) {
    if (deloadSuggested) {
      suggestedWeightKg = Math.max(1, roundToStep(lastWeight * 0.9, 1));
      progressionNote = 'Volume estável em 3 sessões • Considere deload (-10%)';
    } else {
      const step = lastWeight >= 40 ? 2 : 1;
      suggestedWeightKg = roundToStep(lastWeight + step, step);
      progressionNote = hasRecentPR
        ? `PR recente • Próxima meta: ${String(suggestedWeightKg).replace('.', ',')} kg`
        : `Próxima carga sugerida: ${String(suggestedWeightKg).replace('.', ',')} kg`;
    }
  }

  return {
    lastWeightKg: lastWeight > 0 ? lastWeight : null,
    suggestedWeightKg,
    best1RM: best1RM > 0 ? best1RM : null,
    hasRecentPR,
    deloadSuggested,
    progressionNote
  };
};

/**
 * Calcula o custo médio por treino a partir de assinaturas ativas ligadas a academia/treino
 * e da quantidade de treinos registados no período.
 */
export const computeCostPerWorkout = (subscriptions = [], workoutLogs = [], periodDays = 30) => {
  const subs = Array.isArray(subscriptions) ? subscriptions : [];
  const logs = Array.isArray(workoutLogs) ? workoutLogs : [];

  const gymSubs = subs.filter((s) => {
    if (!s || s.active === false) return false;
    const text = `${s.name || ''} ${s.category || ''} ${s.notes || ''}`.toLowerCase();
    return (
      text.includes('academia') ||
      text.includes('gym') ||
      text.includes('treino') ||
      text.includes('box') ||
      text.includes('musculacao') ||
      text.includes('musculação')
    );
  });

  const activePool = gymSubs.length > 0 ? gymSubs : subs.filter((s) => s && s.active !== false);

  const monthlyCost = activePool.reduce((sum, sub) => {
    const amt = Math.max(0, Number(sub?.amount) || 0);
    const cycle = String(sub?.billingCycle || sub?.cycle || 'monthly').toLowerCase();
    if (cycle.includes('week') || cycle.includes('seman')) return sum + amt * 4;
    if (cycle.includes('year') || cycle.includes('anu')) return sum + amt / 12;
    if (cycle.includes('quart') || cycle.includes('trim')) return sum + amt / 3;
    return sum + amt;
  }, 0);

  const safePeriodDays = Math.max(7, Number(periodDays) || 30);
  const cutoffMs = Date.now() - safePeriodDays * 86400000;

  const recentWorkoutsCount = logs.filter((w) => {
    if (!w || typeof w !== 'object') return false;
    const rawTs = w.completedAt ?? w.finishedAt ?? w.timestamp ?? w.createdAt;
    if (typeof rawTs === 'number' && Number.isFinite(rawTs) && rawTs > 0) {
      return rawTs >= cutoffMs;
    }
    return true;
  }).length;

  if (monthlyCost <= 0) {
    return {
      hasSubscription: false,
      monthlyCost: 0,
      workoutsCount: recentWorkoutsCount,
      costPerWorkout: null,
      label: 'Sem assinatura vinculada'
    };
  }

  const periodCost = monthlyCost * (safePeriodDays / 30);
  if (recentWorkoutsCount <= 0) {
    return {
      hasSubscription: true,
      monthlyCost: Math.round(monthlyCost * 100) / 100,
      workoutsCount: 0,
      costPerWorkout: null,
      label: 'Sem treinos no período'
    };
  }

  const costPerWorkout = Math.round((periodCost / recentWorkoutsCount) * 100) / 100;
  return {
    hasSubscription: true,
    monthlyCost: Math.round(monthlyCost * 100) / 100,
    workoutsCount: recentWorkoutsCount,
    costPerWorkout,
    label: `R$ ${costPerWorkout.toFixed(2).replace('.', ',')} / treino`
  };
};
