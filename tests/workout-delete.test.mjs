import assert from 'node:assert/strict';
import { removeWorkoutLog } from '../src/utils/workoutDelete.js';
import { getTodayKey } from '../src/utils/dates.js';

const today = getTodayKey();
const t1 = Date.now() - 10000;
const t2 = Date.now();
const point = (ts, kg, rm) => ({ id: `h-${ts}-abc`, weightKg: kg, est1RM: rm });
const log = (ts, n, extra = {}) => ({
  id: `wlog-${ts}`, workoutNumber: n, dateKey: today, exerciseSummaries: [{ name: 'Supino' }], ...extra
});
const state = {
  workoutCount: 2, xp: 250, streak: 1, workoutCompletedToday: true, workoutDoneDate: today,
  workoutLogs: [
    log(t2, 2, { xpEarned: 50, historyRefs: [{ key: 'supino', pointId: `h-${t2}-abc`, prevSets: [{ weight: 40 }] }] }),
    log(t1, 1) // registro antigo, sem historyRefs
  ],
  exerciseHistory: {
    supino: { best1RM: 60, bestScore: 60, bestWeight: 50, sets: [{ weight: 50 }], sessions: [point(t1, 40, 48), point(t2, 50, 60)] }
  }
};

// Excluir o mais novo: recordes e séries anteriores voltam.
let s = removeWorkoutLog(state, `wlog-${t2}`);
assert.equal(s.xp, 200);
assert.equal(s.workoutCount, 1);
assert.equal(s.streak, 1);
assert.equal(s.workoutCompletedToday, true);
assert.equal(s.exerciseHistory.supino.best1RM, 48);
assert.equal(s.exerciseHistory.supino.bestWeight, 40);
assert.deepEqual(s.exerciseHistory.supino.sets, [{ weight: 40 }]);

// Depois o antigo: tudo zera.
s = removeWorkoutLog(s, `wlog-${t1}`);
assert.equal(s.xp, 0);
assert.equal(s.streak, 0);
assert.equal(s.workoutCompletedToday, false);
assert.deepEqual(s.exerciseHistory, {});

// Excluir o primeiro do dia: o outro herda o XP cheio e é renumerado.
s = removeWorkoutLog(state, `wlog-${t1}`);
assert.equal(s.xp, 200);
assert.equal(s.workoutLogs[0].xpEarned, 200);
assert.equal(s.workoutLogs[0].workoutNumber, 1);
assert.equal(s.exerciseHistory.supino.best1RM, 60);

console.log('workout-delete: ok');
