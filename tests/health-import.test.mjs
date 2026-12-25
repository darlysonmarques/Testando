// Importação do Health Connect: manual prevalece, sem duplicar nem recriar apagados.
import assert from 'node:assert/strict';
import { mergeHealthData } from '../src/utils/healthImport.js';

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
console.log('health-import: ok');
