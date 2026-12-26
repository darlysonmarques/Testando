import { addDays, daysBetween } from './history.js';
import { getTodayKey } from './dates.js';

const toKey = (d) => (typeof d === 'string' ? d : getTodayKey(d));
/** Domingo da semana da data (as linhas de dias do app vão de Dom a Sáb). */
export const weekStartKey = (date) => {
  const key = toKey(date);
  const [y, m, d] = key.split('-').map(Number);
  return addDays(key, -new Date(y, m - 1, d).getDay());
};

/** Letra (A/B) da semana de `date`, sabendo que `letter` vale na semana de `refDate`. */
export const weekLetterFor = (date, letter = 'A', refDate = new Date()) => {
  const weeks = Math.round(daysBetween(weekStartKey(refDate), weekStartKey(date)) / 7);
  return weeks % 2 === 0 ? letter : letter === 'A' ? 'B' : 'A';
};

/** Traz a semana ativa para hoje. Devolve o mesmo objeto se nada mudou. */
export const rollRotationWeek = (state, today = getTodayKey()) => {
  const start = weekStartKey(today);
  if (state.rotationAnchor === start) return state;
  const letter = state.currentRotationWeek || 'A';
  return {
    ...state,
    rotationAnchor: start,
    currentRotationWeek: state.rotationAnchor ? weekLetterFor(today, letter, state.rotationAnchor) : letter
  };
};
