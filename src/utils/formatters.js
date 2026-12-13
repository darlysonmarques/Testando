import { getTodayKey } from '../utils/dates.js';
import { MONTHS_PT } from '../data/constants.js';

export const formatBytesReadable = (bytesVal) => {
  const n = Math.max(0, Number(bytesVal) || 0);
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1).replace('.', ',')} KB`;
  return `${(n / (1024 * 1024)).toFixed(2).replace('.', ',')} MB`;
};

export const formatCompactClock = (msVal) => {
  const totalSec = Math.max(0, Math.round(msVal / 1000));
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  if (h > 0) {
    return (
      String(h).padStart(2, '0') +
      ':' +
      String(m).padStart(2, '0') +
      ':' +
      String(s).padStart(2, '0')
    );
  }
  return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
};

export const formatFinishClock = (ts) => {
  const d = new Date(ts);
  return (
    String(d.getHours()).padStart(2, '0') +
    ':' +
    String(d.getMinutes()).padStart(2, '0')
  );
};

export const formatNoteDate = (ts) => {
  if (!ts) return '';
  const d = new Date(ts);
  if (Number.isNaN(d.getTime())) return '';
  return (
    String(d.getDate()).padStart(2, '0') +
    '/' +
    String(d.getMonth() + 1).padStart(2, '0') +
    ' ' +
    String(d.getHours()).padStart(2, '0') +
    ':' +
    String(d.getMinutes()).padStart(2, '0')
  );
};

export const formatDurationMMSS = (totalSec = 0) => {
  const sec = Math.max(0, Number(totalSec) || 0);
  const mm = String(Math.floor(sec / 60)).padStart(2, '0');
  const ss = String(sec % 60).padStart(2, '0');
  return `${mm}:${ss}`;
};

export const formatDurationCompact = (totalSec) => {
  const sec = Math.max(0, Math.floor(Number(totalSec) || 0));
  const hrs = Math.floor(sec / 3600);
  const mins = Math.floor((sec % 3600) / 60);
  const remSec = sec % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(remSec).padStart(2, '0')}`;
  }
  return `${mins}:${String(remSec).padStart(2, '0')}`;
};

export const formatDurationSummary = (totalSec) => {
  const sec = Math.max(0, Math.floor(Number(totalSec) || 0));
  const hrs = Math.floor(sec / 3600);
  const mins = Math.floor((sec % 3600) / 60);
  const remSec = sec % 60;
  if (hrs > 0) return `${hrs}h ${mins}min`;
  if (mins > 0) return `${mins}min ${remSec}s`;
  return `${remSec}s`;
};

export const formatSleepMinutes = (totalMin) => {
  const m = Math.max(0, Math.round(Number(totalMin) || 0));
  const h = Math.floor(m / 60);
  const rem = m % 60;
  return `${h}h${String(rem).padStart(2, '0')}m`;
};

export const formatFinanceMonthLabel = (ym) => {
  const clean = String(ym || getTodayKey().slice(0, 7));
  const [yStr, mStr] = clean.split('-');
  const year = Number(yStr) || new Date().getFullYear();
  const monthIdx = Math.max(0, Math.min(11, (Number(mStr) || 1) - 1));
  const monthName = MONTHS_PT[monthIdx] || 'Mês';
  const currentYear = new Date().getFullYear();
  return year === currentYear ? monthName : `${monthName.slice(0, 3)}/${String(year).slice(-2)}`;
};

export const normalizeSearchText = (val) => {
  try {
    return String(val ?? '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim();
  } catch (e) {
    return String(val ?? '').toLowerCase().trim();
  }
};
