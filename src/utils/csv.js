import { MEASURE_FIELDS, normalizeMeasures } from './bodyMeasures.js';
import { normalizeWeightLog } from './history.js';

// Separador ";" e vírgula decimal: é o que o Excel em português abre direto.
const cell = (v) => {
  if (typeof v === 'number') return String(v).replace('.', ',');
  let s = String(v ?? '');
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; // evita que a planilha execute como fórmula
  return /[";\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
const toCsv = (rows) => '\uFEFF' + rows.map((r) => r.map(cell).join(';')).join('\r\n');
const brDate = (key) => String(key || '').split('-').reverse().join('/');

export function buildWorkoutCsv(state) {
  const rows = [['Data', 'Treino', 'Exercício', 'Série', 'Tipo', 'Peso (kg)', 'Reps', 'Segundos', 'RIR', 'Resumo']];
  [...(state?.workoutLogs || [])].reverse().forEach((log) => {
    (log.exerciseSummaries || []).filter((e) => e.wasDone).forEach((ex) => {
      const base = [brDate(log.dateKey), log.routineName, ex.name];
      if (!ex.sets?.length) {
        // Treinos antigos guardaram só o resumo do exercício.
        rows.push([...base, '', '', '', '', '', '', ex.bestSetLabel]);
        return;
      }
      ex.sets.forEach((s, i) => {
        const timed = s.type === 'IS';
        rows.push([...base, i + 1, s.type || 'SV', Number(s.weight) || 0, timed ? '' : Number(s.reps) || 0, timed ? Number(s.seconds) || 0 : '', s.rir ?? '', '']);
      });
    });
  });
  return rows.length > 1 ? toCsv(rows) : '';
}

export function buildMeasuresCsv(state) {
  const days = new Map();
  const day = (d) => days.get(d) || days.set(d, {}).get(d);
  normalizeWeightLog(state?.weightLog).forEach((e) => { day(e.date).kg = e.kg; });
  normalizeMeasures(state?.bodyMeasures).forEach((e) => Object.assign(day(e.date), e));
  const rows = [['Data', 'Peso (kg)', ...MEASURE_FIELDS.map((f) => `${f.label} (cm)`)]];
  [...days.keys()].sort().forEach((d) => {
    const e = days.get(d);
    rows.push([brDate(d), e.kg ?? '', ...MEASURE_FIELDS.map((f) => e[f.id] ?? '')]);
  });
  return rows.length > 1 ? toCsv(rows) : '';
}
