import { weekLetterFor } from './rotation.js';

// Próximas ocorrências dos alarmes, para o widget avançar sozinho com o app fechado.
export const buildWidgetAlarms = (alarms, rotationWeek, now = new Date()) => {
  const out = [];
  (Array.isArray(alarms) ? alarms : []).forEach((alarm) => {
    if (!alarm || !alarm.enabled) return;
    const [h, m] = String(alarm.time || '07:00').split(':').map(Number);
    const add = (date) => {
      if (date > now) out.push({ at: date.getTime(), l: alarm.label || 'Alarme' });
    };
    if (alarm.scheduleMode === 'calendar') {
      (alarm.specificDates || []).forEach((key) => {
        const [y, mo, d] = String(key).split('-').map(Number);
        if (y && mo && d) add(new Date(y, mo - 1, d, h, m));
      });
      return;
    }
    for (let i = 0; i <= 7; i += 1) {
      const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i, h, m);
      const useB = alarm.rotative && weekLetterFor(date, rotationWeek || 'A', now) === 'B';
      const days = useB ? alarm.weekBDays : alarm.weekADays;
      if ((days || []).includes(date.getDay())) add(date);
    }
  });
  return out.sort((a, b) => a.at - b.at).slice(0, 30);
};
