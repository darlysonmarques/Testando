import assert from 'node:assert/strict';
import { formatTimeUntil, getAlarmRingMessage } from '../src/utils/alarms.js';

const at = (y, m, d, h = 0, min = 0, s = 0) => new Date(y, m - 1, d, h, min, s, 0);
const NOW = at(2026, 12, 19, 1, 32, 0).getTime(); // sábado 01:32

// Formato do alarme nativo
assert.equal(formatTimeUntil(at(2026, 12, 21, 10, 55), NOW), '2 dias, 9 horas e 23 minutos');
assert.equal(formatTimeUntil(at(2026, 12, 19, 10, 55), NOW), '9 horas e 23 minutos');
assert.equal(formatTimeUntil(at(2026, 12, 19, 2, 32), NOW), '1 hora');
assert.equal(formatTimeUntil(at(2026, 12, 19, 1, 33), NOW), '1 minuto');
assert.equal(formatTimeUntil(at(2026, 12, 20, 1, 32), NOW), '1 dia');
assert.equal(formatTimeUntil(at(2026, 12, 20, 2, 33), NOW), '1 dia, 1 hora e 1 minuto');
// Segundos sobrando contam como mais um minuto
assert.equal(formatTimeUntil(at(2026, 12, 19, 1, 32, 20), NOW), '1 minuto');
// Passado ou inválido
assert.equal(formatTimeUntil(at(2026, 12, 19, 1, 0), NOW), '');
assert.equal(formatTimeUntil('x', NOW), '');

// Mensagem do alarme: segunda a sexta às 10:55, hoje é sábado
const weekday = { enabled: true, time: '10:55', scheduleMode: 'weekly', rotative: false, weekADays: [1, 2, 3, 4, 5], weekBDays: [] };
const msg = getAlarmRingMessage(weekday, 'A');
assert.match(msg, /^O alarme disparará em .+\.$/);
// Desligado ou sem dias: sem mensagem
assert.equal(getAlarmRingMessage({ ...weekday, enabled: false }, 'A'), '');
assert.equal(getAlarmRingMessage({ ...weekday, weekADays: [] }, 'A'), '');
// Calendário com datas só no passado: sem mensagem
assert.equal(getAlarmRingMessage({ enabled: true, time: '08:00', scheduleMode: 'calendar', specificDates: ['2020-01-01'] }, 'A'), '');

console.log('alarm-countdown: ok');
