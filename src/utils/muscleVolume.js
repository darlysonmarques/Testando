import { splitMuscles } from './muscles.js';
import { weekStartKey } from './rotation.js';
import { getWorkoutLogDateKey } from './workoutDelete.js';

const norm = (v) => String(v || '').trim().toLowerCase();

/**
 * Séries feitas na semana (domingo a sábado) por grupo muscular. Aquecimento (AQ) não conta.
 * Exercício com vários grupos soma a série em cada um. Grupos das fichas sem série aparecem com 0.
 */
export const weeklyMuscleSets = (state, today) => {
  const start = weekStartKey(today);
  const muscleOf = new Map();
  const totals = new Map();
  const add = (muscle, n) => {
    const key = norm(muscle);
    const cur = totals.get(key) || { muscle, sets: 0 };
    totals.set(key, { ...cur, sets: cur.sets + n });
  };
  Object.values(state.exerciseHistory || {}).forEach((h) => muscleOf.set(norm(h.exerciseName), h.muscle));
  (state.userExercises || []).forEach((e) => e.muscle && muscleOf.set(norm(e.name), e.muscle));
  (state.routines || []).forEach((r) => (r.exercises || []).forEach((e) => {
    if (!e.muscle) return;
    muscleOf.set(norm(e.name), e.muscle);
    splitMuscles(e.muscle).forEach((m) => add(m, 0));
  }));
  (state.workoutLogs || []).forEach((log) => {
    const day = getWorkoutLogDateKey(log);
    if (!day || weekStartKey(day) !== start) return;
    (log.exerciseSummaries || []).forEach((ex) => {
      const n = (ex.sets || []).filter((s) => s.type !== 'AQ').length;
      if (!n) return;
      const groups = splitMuscles(muscleOf.get(norm(ex.name)));
      (groups.length ? groups : ['Sem grupo']).forEach((m) => add(m, n));
    });
  });
  return [...totals.values()].sort((a, b) => b.sets - a.sets || a.muscle.localeCompare(b.muscle, 'pt-BR'));
};
