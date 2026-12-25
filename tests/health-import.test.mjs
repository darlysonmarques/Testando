// Importação do Health Connect: manual prevalece, sem duplicar nem recriar apagados.
import assert from 'node:assert/strict';
import { mergeHealthData } from '../src/utils/healthImport.js';
import { applyNativeSteps } from '../src/utils/steps.js';

const at = (d, h, m = 0) => new Date(2026, 11, d, h, m).getTime();
const now = at(25, 12);
const data = {
  sleep: [
    { start: at(19, 23), end: at(20, 7), awakeMinutes: 30 },
    { start: at(20, 14), end: at(20, 15) }, // cochilo no mesmo dia
    { start: at(20, 23), end: at(21, 6) }
  ],
  weight: [{ time: at(22, 8), kg: 71 }, { time: at(22, 20), kg: 71.4 }, { time: at(21, 8), kg: 99 }]
};
const state = { weightLog: [{ date: '2026-12-21', kg: 70 }], sleepTracker: { logs: [{ id: 'm', dateKey: '2026-12-21', durationMinutes: 400 }] } };

const r = mergeHealthData(state, data, {}, now);
assert.equal(r.sleepAdded, 1);
assert.deepEqual(r.sleepLogs.map((l) => l.dateKey), ['2026-12-21', '2026-12-20']);
assert.equal(r.sleepLogs[0].id, 'm');
assert.equal(r.sleepLogs[1].durationMinutes, 450);
assert.equal(r.sleepLogs[1].bedTime, '23:00');
assert.deepEqual(r.weightLog, [{ date: '2026-12-21', kg: 70 }, { date: '2026-12-22', kg: 71.4 }]);
assert.equal(r.latestKg, 71.4);

// apagado pela pessoa não volta
const again = mergeHealthData({ weightLog: [], sleepTracker: { logs: [] } }, data, r.seen, now);
assert.equal(again.sleepAdded + again.weightAdded, 0);
// registro manual mais novo não é trocado pelo importado mais antigo
assert.equal(mergeHealthData({ weightLog: [{ date: '2026-12-24', kg: 69 }] }, data, {}, now).latestKg, null);

// passos: maior valor do dia (sem somar) + digitados à mão
const extra = {
  steps: [{ date: '2026-12-25', count: 5000 }, { date: '2026-12-24', count: 3000 }],
  exercise: [{ id: 'e1', start: at(24, 7), end: at(24, 8), kind: 'running' }]
};
const base = { lastStepDate: '2026-12-25', steps: 4200, stepsManual: { '2026-12-25': 200 }, stepsHistory: { '2026-12-24': 9000 }, workoutLogs: [{ id: 'wlog-1' }] };
const s = mergeHealthData(base, extra, {}, now);
assert.equal(s.stepsPatch.steps, 5200);
assert.equal(s.stepsPatch.stepsHistory['2026-12-24'], 9000);
assert.equal(s.workoutsAdded, 1);
assert.equal(s.healthWorkouts[0].source, 'health');
// repetir não duplica; apagado não volta
assert.equal(mergeHealthData({ ...base, healthWorkouts: s.healthWorkouts }, extra, s.seen, now).healthWorkouts.length, 1);
assert.equal(mergeHealthData(base, extra, s.seen, now).healthWorkouts.length, 0);
// o contador ao vivo não apaga o valor do Health Connect
const live = applyNativeSteps({ ...base, ...s.stepsPatch, stepsGoal: 8000 }, { nativeDateKey: '2026-12-25', nativeTodaySteps: 4100 }, '2026-12-25', () => {});
assert.equal(live.steps, 5200);
console.log('health-import: ok');
