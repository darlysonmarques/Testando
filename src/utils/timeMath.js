import { getTodayKey } from '../utils/dates.js';

export const parseTimeToMinutes = (hhmm, fallbackMin) => {
  if (typeof hhmm !== 'string') return fallbackMin;
  const parts = hhmm.split(':');
  if (parts.length !== 2) return fallbackMin;
  const h = Number(parts[0]);
  const m = Number(parts[1]);
  if (!Number.isInteger(h) || !Number.isInteger(m) || h < 0 || h > 23 || m < 0 || m > 59) {
    return fallbackMin;
  }
  return h * 60 + m;
};

export const isMinutesInRange = (currentMin, startMin, endMin) => {
  if (startMin === endMin) return true;
  if (startMin < endMin) {
    return currentMin >= startMin && currentMin < endMin;
  }
  // Intervalo atravessando meia-noite (ex.: 18:00 às 06:00)
  return currentMin >= startMin || currentMin < endMin;
};

export const subtractMinutesHHMM = (hhmm, minusMin) => {
  const m = String(hhmm || '').match(/^(\d{2}):(\d{2})$/);
  if (!m) return '22:30';
  const total = ((Number(m[1]) * 60 + Number(m[2]) - minusMin) % 1440 + 1440) % 1440;
  return String(Math.floor(total / 60)).padStart(2, '0') + ':' + String(total % 60).padStart(2, '0');
};

export const computeNextStopAtMillis = (hhmm) => {
  const m = String(hhmm || '').match(/^(\d{2}):(\d{2})$/);
  if (!m) return 0;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h < 0 || h > 23 || min < 0 || min > 59) return 0;
  const now = new Date();
  const target = new Date(now.getFullYear(), now.getMonth(), now.getDate(), h, min, 0, 0);
  if (target.getTime() <= now.getTime() + 15000) {
    target.setDate(target.getDate() + 1);
  }
  return target.getTime();
};

export const computeSleepMinutes = (bedStr, wakeStr) => {
  const mb = String(bedStr || '').match(/^(\d{1,2}):(\d{2})$/);
  const mw = String(wakeStr || '').match(/^(\d{1,2}):(\d{2})$/);
  if (!mb || !mw) return 480;
  const bMin = Number(mb[1]) * 60 + Number(mb[2]);
  const wMin = Number(mw[1]) * 60 + Number(mw[2]);
  let diff = wMin - bMin;
  if (diff <= 0) diff += 1440;
  return Math.max(15, Math.min(1440, diff));
};

// Diferença circular (em minutos) entre dois horários do dia, considerando a virada da meia-noite.
const circularDiffMin = (aMin, bMin) => {
  const d = Math.abs(aMin - bMin) % 1440;
  return Math.min(d, 1440 - d);
};

/**
 * Nota do sono (0-100):
 *  - 40 pts Duração vs. meta (dormir demais também desconta, a partir de 1h acima da meta)
 *  - 15 pts Qualidade registrada
 *  - 15 pts Pontualidade: quão perto o horário de dormir ficou do horário ideal (objetivo, calculado)
 *  - 30 pts Resumo da noite (10 por item marcado)
 * opts.targetBedtime: "HH:MM" do horário ideal de dormir (sem ele, a pontualidade vale um valor neutro).
 */
export const computeSleepScore = (log, targetMin = 480, opts = {}) => {
  if (!log) return 0;
  const safeTarget = Math.max(60, Number(targetMin) || 480);
  const mins = Math.max(0, Number(log.durationMinutes || 0));

  // Duração (40): proporcional até a meta; excesso > 60 min perde até 12 pts (chega ao máximo em +3h)
  let durationPts = Math.min(40, (mins / safeTarget) * 40);
  const over = mins - safeTarget - 60;
  if (over > 0) durationPts -= Math.min(12, (over / 120) * 12);
  durationPts = Math.max(0, Math.round(durationPts));

  // Qualidade (15)
  const qualityMap = { excelente: 15, boa: 11, regular: 7, ruim: 3 };
  const qualityPts = qualityMap[log.quality] ?? 11;

  // Pontualidade (15): até 15 min de diferença = nota cheia; 2h ou mais = zero
  let punctualityPts = 10;
  const bedMin = parseTimeToMinutes(log.bedTime, null);
  const targetBedMin = parseTimeToMinutes(opts && opts.targetBedtime, null);
  if (bedMin !== null && targetBedMin !== null) {
    const dev = circularDiffMin(bedMin, targetBedMin);
    const ratio = Math.max(0, Math.min(1, 1 - (dev - 15) / 105));
    punctualityPts = Math.round(15 * ratio);
  }

  // Resumo da noite (30)
  const checks = log.hygieneChecks || {};
  const hygienePts =
    (checks.idealBedtime ? 10 : 0) +
    (checks.wokeWithAlarm ? 10 : 0) +
    (checks.consistentSchedule ? 10 : 0);

  return Math.max(0, Math.min(100, durationPts + qualityPts + punctualityPts + hygienePts));
};

export const getTomorrowKey = () => {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return getTodayKey(d);
};

export const getNowTimeHHMM = () => {
  const d = new Date();
  return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
};

export const toggleDateInList = (list, dateKey) => {
  return list.includes(dateKey) ? list.filter((d) => d !== dateKey) : [...list, dateKey].sort();
};
