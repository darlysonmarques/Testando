import { weekLetterFor } from './rotation.js';
export const getNextAlarmOccurrence = (alarm, currentRotationWeek) => {
  if (!alarm || !alarm.enabled) return null;
  const [hours, minutes] = (alarm.time || '07:00').split(':').map(Number);
  const now = new Date();

  if (alarm.scheduleMode === 'calendar') {
    const dates = Array.isArray(alarm.specificDates) ? [...alarm.specificDates].sort() : [];
    for (const key of dates) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) continue;
      const [y, m, d] = key.split('-').map(Number);
      const candidate = new Date(y, m - 1, d, hours, minutes, 0, 0);
      if (candidate > now) return candidate;
    }
    return null;
  }

  // Alarme rotativo pode só tocar na outra semana: olha até 14 dias, cada data com sua letra.
  for (let offset = 0; offset <= 14; offset++) {
    const candidate = new Date(now);
    candidate.setDate(now.getDate() + offset);
    candidate.setHours(hours, minutes, 0, 0);
    if (candidate <= now) continue;
    const useB = alarm.rotative && weekLetterFor(candidate, currentRotationWeek || 'A', now) === 'B';
    const days = useB ? alarm.weekBDays : alarm.weekADays;
    if (days?.includes(candidate.getDay())) return candidate;
  }
  return null;
};

export const buildHydrationTriggerTimestamps = (hr, nowMillis = Date.now()) => {
  if (!hr || !hr.enabled) return [];
  const baseNow = new Date(nowMillis);
  const results = [];

  if (hr.mode === 'customTimes') {
    const times = Array.isArray(hr.customTimes) ? hr.customTimes : [];
    times.slice(0, 30).forEach((tStr) => {
      if (!/^\d{2}:\d{2}$/.test(tStr)) return;
      const [hh, mm] = tStr.split(':').map(Number);
      const candidate = new Date(baseNow);
      candidate.setHours(hh, mm, 0, 0);
      if (candidate.getTime() <= nowMillis) {
        candidate.setDate(candidate.getDate() + 1);
      }
      if (!hr.snoozeUntilMillis || candidate.getTime() >= hr.snoozeUntilMillis) {
        results.push(candidate.getTime());
      }
    });
    return results.sort((a, b) => a - b);
  }

  const [sh, sm] = (hr.startTime || '07:00').split(':').map(Number);
  const [eh, em] = (hr.endTime || '21:50').split(':').map(Number);
  const stepMinutes = Math.max(5, Number(hr.intervalMinutes) || 60);
  const startMins = sh * 60 + sm;
  const endMins = eh * 60 + em;
  if (endMins < startMins) return [];

  for (let m = startMins; m <= endMins && results.length < 30; m += stepMinutes) {
    const candidate = new Date(baseNow);
    candidate.setHours(Math.floor(m / 60), m % 60, 0, 0);
    if (candidate.getTime() <= nowMillis) {
      candidate.setDate(candidate.getDate() + 1);
    }
    if (hr.snoozeUntilMillis && candidate.getTime() < hr.snoozeUntilMillis) continue;
    results.push(candidate.getTime());
  }

  return results.sort((a, b) => a - b);
};

const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;

// Tempo até uma data, no estilo do alarme nativo: "2 dias, 9 horas e 23 minutos".
// Os minutos são arredondados para cima, então bate com o relógio na tela.
export const formatTimeUntil = (target, nowMillis = Date.now()) => {
  const diffMs = (target instanceof Date ? target.getTime() : Number(target)) - nowMillis;
  if (!Number.isFinite(diffMs) || diffMs <= 0) return '';
  const totalMinutes = Math.max(1, Math.ceil(diffMs / 60000));
  const days = Math.floor(totalMinutes / 1440);
  const hours = Math.floor((totalMinutes % 1440) / 60);
  const minutes = totalMinutes % 60;
  const parts = [];
  if (days) parts.push(plural(days, 'dia', 'dias'));
  if (hours) parts.push(plural(hours, 'hora', 'horas'));
  if (minutes) parts.push(plural(minutes, 'minuto', 'minutos'));
  if (parts.length === 1) return parts[0];
  return `${parts.slice(0, -1).join(', ')} e ${parts[parts.length - 1]}`;
};

// Mensagem do toast ao ligar/criar um alarme. Vazia se ele não tem próxima ocorrência.
export const getAlarmRingMessage = (alarm, currentRotationWeek, nowMillis = Date.now()) => {
  const next = getNextAlarmOccurrence(alarm, currentRotationWeek);
  if (!next) return '';
  const text = formatTimeUntil(next, nowMillis);
  return text ? `O alarme disparará em ${text}.` : '';
};
