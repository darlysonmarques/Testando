import { MAX_AGE, MAX_CALORIE_GOAL, MAX_HEIGHT_CM, MAX_WATER_GOAL_ML, MAX_WEIGHT_KG, MIN_AGE, MIN_CALORIE_GOAL, MIN_HEIGHT_CM, MIN_WATER_GOAL_ML, MIN_WEIGHT_KG } from '../data/constants.js';

export const clampRange = (num, min, max, fallback) => {
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, num));
};

export const clampWaterGoal = (val) => {
  const num = parseFloat(String(val ?? '').replace(',', '.'));
  if (!Number.isFinite(num) || num <= 0) return MIN_WATER_GOAL_ML;
  const mlCandidate = num < 15 ? Math.round(num * 1000) : Math.round(num);
  return Math.min(MAX_WATER_GOAL_ML, Math.max(MIN_WATER_GOAL_ML, mlCandidate));
};

export const clampCalorieGoal = (val) => {
  const num = Math.round(parseFloat(String(val ?? '').replace(',', '.')));
  if (!Number.isFinite(num) || num <= 0) return MIN_CALORIE_GOAL;
  return Math.min(MAX_CALORIE_GOAL, Math.max(MIN_CALORIE_GOAL, num));
};

export const clampWeightKg = (val) => {
  const num = parseFloat(String(val ?? '').replace(',', '.'));
  if (!Number.isFinite(num) || num <= 0) return MIN_WEIGHT_KG;
  return Math.min(MAX_WEIGHT_KG, Math.max(MIN_WEIGHT_KG, Number(num.toFixed(1))));
};

export const clampAge = (val) => {
  const trimmed = String(val ?? '').trim();
  if (!trimmed) return MIN_AGE;
  const num = Math.round(parseFloat(trimmed.replace(',', '.')));
  if (!Number.isFinite(num) || num < MIN_AGE) return MIN_AGE;
  return Math.min(MAX_AGE, num);
};

export const normalizeProfileGender = (val) => (val === 'female' ? 'female' : 'male');

export const calculateAgeFromBirthDate = (birthDateStr, fallbackAge = 21) => {
  const clean = String(birthDateStr ?? '').trim();
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(clean);
  if (!m) return clampAge(fallbackAge);
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  if (!year || month < 1 || month > 12 || day < 1 || day > 31) {
    return clampAge(fallbackAge);
  }
  const today = new Date();
  let age = today.getFullYear() - year;
  const curMonth = today.getMonth() + 1;
  const curDay = today.getDate();
  if (curMonth < month || (curMonth === month && curDay < day)) {
    age -= 1;
  }
  return clampAge(age);
};

export const getDefaultBirthDateForAge = (ageVal) => {
  const cleanAge = clampAge(ageVal);
  const today = new Date();
  const y = today.getFullYear() - cleanAge;
  const mm = String(today.getMonth() + 1).padStart(2, '0');
  const dd = String(today.getDate()).padStart(2, '0');
  return `${y}-${mm}-${dd}`;
};

export const applyGenericDateMask = (raw) => {
  const digits = String(raw || '').replace(/\D/g, '').slice(0, 8);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
};

export const parseBrGenericDateToIso = (brStr) => {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(String(brStr || '').trim());
  if (!m) return '';
  const dd = Number(m[1]);
  const mm = Number(m[2]);
  const yyyy = Number(m[3]);
  if (yyyy < 1950 || yyyy > 2100 || mm < 1 || mm > 12 || dd < 1 || dd > 31) return '';
  const dt = new Date(yyyy, mm - 1, dd);
  if (dt.getFullYear() !== yyyy || dt.getMonth() !== mm - 1 || dt.getDate() !== dd) return '';
  return `${yyyy}-${String(mm).padStart(2, '0')}-${String(dd).padStart(2, '0')}`;
};

export const formatIsoGenericDateToBr = (isoStr) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(isoStr || '').trim());
  return m ? `${m[3]}/${m[2]}/${m[1]}` : '';
};

export const parseLocalDateKey = (dateKeyStr) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dateKeyStr ?? '').trim());
  if (!m) return null;
  const dt = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  dt.setHours(0, 0, 0, 0);
  return Number.isNaN(dt.getTime()) ? null : dt;
};

export const formatIsoBirthDateToBr = (isoStr) => {
  const clean = String(isoStr ?? '').trim();
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(clean);
  if (!m) return '';
  return `${m[3]}/${m[2]}/${m[1]}`;
};

export const applyBirthDateSlashMask = (rawInput) => {
  const digits = String(rawInput ?? '').replace(/\D/g, '').slice(0, 8);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
};

export const parseBrBirthDateToIso = (brStr) => {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(String(brStr ?? '').trim());
  if (!m) return null;
  const day = Number(m[1]);
  const month = Number(m[2]);
  const year = Number(m[3]);
  const today = new Date();
  const maxYear = today.getFullYear();
  if (year < 1920 || year > maxYear) return null;
  if (month < 1 || month > 12) return null;
  const maxDay = new Date(year, month, 0).getDate();
  if (day < 1 || day > maxDay) return null;
  const iso = `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  if (iso > getTodayKey()) return null;
  return iso;
};

export const clampHeightCm = (val, fallback = 170) => {
  const trimmed = String(val ?? '').trim();
  if (!trimmed) return fallback;
  const num = Math.round(parseFloat(trimmed.replace(',', '.')));
  if (!Number.isFinite(num) || num <= 0) return fallback;
  return Math.min(MAX_HEIGHT_CM, Math.max(MIN_HEIGHT_CM, num));
};

export const formatVolumeLabel = (ml) => {
  const n = Math.max(0, Number(ml) || 0);
  if (n >= 1000) {
    const liters = n / 1000;
    return (Number.isInteger(liters) ? liters.toFixed(0) : liters.toFixed(1).replace('.', ',')) + ' L';
  }
  return n + ' ml';
};

export const formatKcalLabel = (kcal) => {
  const n = Math.max(0, Math.round(Number(kcal) || 0));
  return n.toLocaleString('pt-BR') + ' kcal';
};

export const formatIntervalLabel = (mins) => {
  const m = Math.max(5, Number(mins) || 60);
  if (m >= 60 && m % 60 === 0) return m / 60 + 'h';
  if (m >= 60) return (m / 60).toFixed(1).replace('.', ',') + 'h';
  return m + ' min';
};

export const formatIsoDateKey = (year, monthIndex, day) => {
  return (
    year +
    '-' +
    String(monthIndex + 1).padStart(2, '0') +
    '-' +
    String(day).padStart(2, '0')
  );
};

export const getTodayKey = (dateObj) => {
  const ref = dateObj instanceof Date && !Number.isNaN(dateObj.getTime()) ? dateObj : new Date();
  return formatIsoDateKey(ref.getFullYear(), ref.getMonth(), ref.getDate());
};

export const formatShortDatePt = (dateKey) => {
  if (!dateKey || !/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return dateKey;
  const [y, m, d] = dateKey.split('-');
  return d + '/' + m + '/' + y;
};
