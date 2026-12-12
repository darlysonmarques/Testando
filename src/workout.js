import { randSuffix } from '../ids.js';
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
