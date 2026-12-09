import { randSuffix } from '../ids.js';
import { WORKOUT_ROUTINE_CATEGORIES } from '../data/constants.js';
import { clampWaterGoal, getTodayKey } from './dates.js';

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

export const createExerciseItem = (name, muscle = 'Geral', weight = 20, reps = 10, customSets = null) => ({
  id: 'ex-' + Date.now() + '-' + randSuffix(6),
  name,
  muscle,
  sets:
    Array.isArray(customSets) && customSets.length > 0
      ? customSets.map((s, idx) => ({
          id: 's-' + Date.now() + '-' + randSuffix(6) + '-' + idx,
          type: s.type === 'AQ' ? 'AQ' : 'SV',
          weight: Number(s.weight ?? weight) || 0,
          reps: Number(s.reps ?? reps) || 10,
          rir: Number(s.rir ?? (s.type === 'AQ' ? 3 : 0)) || 0,
          done: false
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


// ---------------------------------------------------------------------------
// Datas, treino planejado × feito e "dia de treino"
// ---------------------------------------------------------------------------
const DATE_KEY_RE = /^\d{4}-\d{2}-\d{2}$/;

export const isDateKey = (v) => typeof v === 'string' && DATE_KEY_RE.test(v);

export const dateKeyToDate = (dateKey) => {
  if (!isDateKey(dateKey)) return null;
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, m - 1, d);
};

// Data (YYYY-MM-DD) de um treino concluído. Lê o campo gravado explicitamente (dateKey)
// e só cai nos formatos antigos (createdAt, e por último o timestamp dentro do id
// "wlog-<timestamp>") para registros criados antes da correção.
export const getWorkoutLogDateKey = (wl) => {
  if (!wl) return '';
  if (isDateKey(wl.dateKey)) return wl.dateKey;
  const tsCandidates = [Number(wl.completedAt), Number(wl.createdAt)];
  if (typeof wl.id === 'string' && wl.id.startsWith('wlog-')) {
    tsCandidates.push(parseInt(wl.id.slice(5), 10));
  }
  for (const ts of tsCandidates) {
    if (Number.isFinite(ts) && ts > 0) {
      const d = new Date(ts);
      if (!Number.isNaN(d.getTime())) return getTodayKey(d);
    }
  }
  return '';
};

// Preenche dateKey/createdAt nos registros antigos (roda uma vez ao carregar o estado).
export const backfillWorkoutLogDates = (logs) => {
  if (!Array.isArray(logs)) return [];
  return logs.map((wl) => {
    if (!wl || isDateKey(wl.dateKey)) return wl;
    const dk = getWorkoutLogDateKey(wl);
    if (!dk) return wl;
    const next = { ...wl, dateKey: dk };
    if (!Number.isFinite(Number(next.createdAt)) && typeof wl.id === 'string' && wl.id.startsWith('wlog-')) {
      const ts = parseInt(wl.id.slice(5), 10);
      if (Number.isFinite(ts) && ts > 0) next.createdAt = ts;
    }
    return next;
  });
};

export const normalizeRoutineWeekDays = (routine) => {
  const raw = Array.isArray(routine?.weekDays) ? routine.weekDays : [];
  return [...new Set(raw.map(Number).filter((n) => Number.isInteger(n) && n >= 0 && n <= 6))].sort((a, b) => a - b);
};

export const getPlannedRoutinesForDate = (routines, dateKey) => {
  const d = dateKeyToDate(dateKey);
  if (!d || !Array.isArray(routines)) return [];
  const dow = d.getDay();
  return routines.filter((r) => r && normalizeRoutineWeekDays(r).includes(dow));
};

export const getWorkoutLogsForDate = (logs, dateKey) =>
  (Array.isArray(logs) ? logs : []).filter((wl) => wl && getWorkoutLogDateKey(wl) === dateKey);

export const getCardioLogsForDate = (logs, dateKey) =>
  (Array.isArray(logs) ? logs : []).filter((c) => c && c.dateKey === dateKey);

// Um treino concluído conta para a rotina pelo routineId; registros antigos (sem routineId) pelo nome.
export const isRoutineDoneInLogs = (routine, dayLogs) =>
  (Array.isArray(dayLogs) ? dayLogs : []).some((wl) =>
    wl.routineId ? wl.routineId === routine.id : wl.routineName === routine.name
  );

// "Dia de treino": há rotina planejada para o dia da semana, ou já houve treino/cárdio na data.
// Para o jejum só vale o planejado (includeDone=false), assim a meta não muda no meio do jejum.
export const isTrainingDay = (state, dateKey, includeDone = true) => {
  if (!state || !isDateKey(dateKey)) return false;
  if (getPlannedRoutinesForDate(state.routines, dateKey).length > 0) return true;
  if (!includeDone) return false;
  return (
    getWorkoutLogsForDate(state.workoutLogs, dateKey).length > 0 ||
    getCardioLogsForDate(state.cardioLogs, dateKey).length > 0
  );
};

export const TRAINING_DAY_DEFAULTS = {
  enabled: true,
  waterBonusMl: 500,
  kcalBonus: 200,
  fastCapHours: 14
};

export const getTrainingDayAdjust = (state) => {
  const raw = state?.trainingDayAdjust && typeof state.trainingDayAdjust === 'object' ? state.trainingDayAdjust : {};
  const num = (v, min, max, fb) => {
    const n = Number(v);
    return Number.isFinite(n) ? Math.min(max, Math.max(min, Math.round(n))) : fb;
  };
  return {
    enabled: raw.enabled === undefined ? TRAINING_DAY_DEFAULTS.enabled : Boolean(raw.enabled),
    waterBonusMl: num(raw.waterBonusMl, 0, 2000, TRAINING_DAY_DEFAULTS.waterBonusMl),
    kcalBonus: num(raw.kcalBonus, 0, 1500, TRAINING_DAY_DEFAULTS.kcalBonus),
    fastCapHours: num(raw.fastCapHours, 8, 20, TRAINING_DAY_DEFAULTS.fastCapHours)
  };
};

// Bônus de meta aplicado apenas quando a data é um dia de treino e o ajuste está ligado.
export const getTrainingDayBonuses = (state, dateKey) => {
  const adj = getTrainingDayAdjust(state);
  const active = adj.enabled && isTrainingDay(state, dateKey, true);
  return {
    active,
    waterBonusMl: active ? adj.waterBonusMl : 0,
    kcalBonus: active ? adj.kcalBonus : 0
  };
};

export const getEffectiveWaterGoal = (state, dateKey) =>
  clampWaterGoal((Number(state?.waterGoal) || 0) + getTrainingDayBonuses(state, dateKey).waterBonusMl);
