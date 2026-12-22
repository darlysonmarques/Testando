import assert from 'node:assert/strict';
import fs from 'node:fs';
import { startFromAlarm, workoutKeyFromTarget } from '../src/utils/workoutAlarmStart.js';

assert.equal(workoutKeyFromTarget('workout'), null, 'destino antigo segue o caminho das notificações');
assert.equal(workoutKeyFromTarget('workout:r1'), 'r1');

const run = (key, state, activeSession = null) => {
  const log = { started: null, state, subTab: '', toasts: [] };
  startFromAlarm(key, {
    state, activeSession,
    setActiveSession: () => {},
    setState: (fn) => { log.state = fn(log.state); },
    setWorkoutSubTab: (v) => { log.subTab = v; },
    startActiveWorkoutSession: (r) => { log.started = r.id; },
    triggerToast: (t) => log.toasts.push(t)
  });
  return log;
};

const base = { routines: [{ id: 'r1' }], cardioTemplates: [] };
assert.equal(run('r1', base).started, 'r1');
assert.equal(run('r1', base, { routineId: 'r2' }).started, null, 'não substitui treino em andamento');
assert.equal(run('sumiu', base).started, null);
const tpl = { modality: 'Corrida', intensity: 'Moderado', durationMin: 30 };
assert.equal(run('cardio', { ...base, cardioTemplates: [tpl] }).state.activeCardioSession.modality, 'Corrida');
assert.ok(!run('cardio', { ...base, cardioTemplates: [tpl, tpl] }).state.activeCardioSession);

const java = fs.readFileSync('setup-android.cjs', 'utf8');
for (const t of ['"INICIAR TREINO"', '"TREINO"', 'requestDismissKeyguard', '"workout:" + alarmId']) assert.ok(java.includes(t), t);
console.log('workout-alarm-start: ok');
