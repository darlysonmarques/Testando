import assert from 'node:assert';
import { cycleForecast, rollCycle, stepLabel } from '../src/utils/cycle.js';
import { rollRotationWeek, weekLetterFor } from '../src/utils/rotation.js';
import { getNextAlarmOccurrence } from '../src/utils/alarms.js';

const routines = [{ id: 'p', name: 'Push' }, { id: 'l', name: 'Pull' }];
const step = (routineId) => ({ id: String(routineId), routineId, cardio: false });
const base = (extra) => ({ routines, workoutLogs: [], workoutPlan: { mode: 'cycle', steps: [step('p'), step('l'), step(null)], pos: 0, date: '2026-12-01' }, ...extra });
const names = (s, today) => cycleForecast(s, 4, today).map((x) => stepLabel(x, routines));

assert.deepStrictEqual(names(base(), '2026-12-01'), ['Push', 'Pull', 'Folga', 'Push']);
// Sem treinar, o Push espera.
assert.strictEqual(rollCycle(base(), '2026-12-04').workoutPlan.pos, 0);
// Treinou: avança; a folga passa sozinha.
const done = base({ workoutLogs: [{ dateKey: '2026-12-01', routineId: 'p' }, { dateKey: '2026-12-02', routineId: 'l' }] });
assert.strictEqual(rollCycle(done, '2026-12-03').workoutPlan.pos, 2);
assert.strictEqual(rollCycle(done, '2026-12-04').workoutPlan.pos, 0);
// Descansar hoje não consome o passo.
const rest = base(); rest.workoutPlan.restDate = '2026-12-01';
assert.deepStrictEqual(names(rest, '2026-12-01'), ['Folga', 'Push', 'Pull', 'Folga']);

assert.strictEqual(weekLetterFor('2026-12-13', 'A', '2026-12-12'), 'B');
assert.strictEqual(weekLetterFor('2026-12-20', 'A', '2026-12-12'), 'A');
const rolled = rollRotationWeek({ currentRotationWeek: 'A', rotationAnchor: '2026-12-06' }, '2026-12-14');
assert.strictEqual(rolled.currentRotationWeek, 'B');
assert.strictEqual(rollRotationWeek(rolled, '2026-12-15'), rolled);
// Alarme que só toca na semana B é agendado mesmo com a semana A ativa.
const next = getNextAlarmOccurrence({ enabled: true, rotative: true, time: '06:00', weekADays: [], weekBDays: [1] }, 'A');
assert.ok(next && next.getDay() === 1);
console.log('cycle: ok');
