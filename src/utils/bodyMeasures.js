import { isDateKey } from './history.js';

export const MEASURE_FIELDS = [
  { id: 'waist', label: 'Cintura' },
  { id: 'chest', label: 'Peito' },
  { id: 'hip', label: 'Quadril' },
  { id: 'arm', label: 'Braço' },
  { id: 'thigh', label: 'Coxa' }
];
const MAX_ENTRIES = 366;

const cm = (v) => {
  const n = Number(String(v ?? '').replace(',', '.'));
  return Number.isFinite(n) && n > 0 && n <= 300 ? Math.round(n * 10) / 10 : null;
};

/** Um registro por dia, do mais antigo ao mais novo, só com medidas válidas. */
export function normalizeMeasures(raw) {
  const byDate = new Map();
  (Array.isArray(raw) ? raw : []).forEach((e) => {
    if (!e || !isDateKey(e.date)) return;
    const entry = { ...(byDate.get(e.date) || { date: e.date }) };
    MEASURE_FIELDS.forEach(({ id }) => {
      const value = cm(e[id]);
      if (value !== null) entry[id] = value;
    });
    if (Object.keys(entry).length > 1) byDate.set(e.date, entry);
  });
  return Array.from(byDate.values())
    .sort((a, b) => (a.date < b.date ? -1 : 1))
    .slice(-MAX_ENTRIES);
}
