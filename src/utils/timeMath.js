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

export const computeSleepScore = (log, targetMin = 480) => {
  if (!log) return 0;
  const safeTarget = Math.max(60, Number(targetMin) || 480);
  const mins = Math.max(0, Number(log.durationMinutes || 0));
  // 50% Duração vs. Meta
  const durationPts = Math.min(50, Math.round((mins / safeTarget) * 50));
  // 20% Qualidade registrada
  const qualityMap = { excelente: 20, boa: 15, regular: 10, ruim: 4 };
  const qualityPts = qualityMap[log.quality] ?? 15;
  // 30% Resumo da noite (+10% cada item marcado)
  const checks = log.hygieneChecks || {};
  const hygienePts =
    (checks.idealBedtime ? 10 : 0) +
    (checks.wokeWithAlarm ? 10 : 0) +
    (checks.consistentSchedule ? 10 : 0);
  return Math.max(0, Math.min(100, durationPts + qualityPts + hygienePts));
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
