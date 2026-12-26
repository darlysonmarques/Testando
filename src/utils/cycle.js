// Ciclo de treino: lista de passos (treino, cárdio ou folga) que se repete, sem depender do dia da semana.
// Folga passa com o calendário; treino e cárdio esperam até serem feitos.
import { addDays, daysBetween } from './history.js';
import { getTodayKey } from './dates.js';

const REST = { routineId: null, cardio: false };
export const isCycle = (state) => state?.workoutPlan?.mode === 'cycle' && state.workoutPlan.steps?.length > 0;
export const isRest = (step) => !step?.routineId && !step?.cardio;

export const isStepDone = (state, step, dateKey) => {
  if (isRest(step)) return false;
  if (step.routineId) return (state.workoutLogs || []).some((l) => l.dateKey === dateKey && l.routineId === step.routineId);
  return (state.cardioLogs || []).some((l) => l.dateKey === dateKey);
};

/** Avança o ciclo até hoje. Devolve o mesmo objeto se nada mudou. */
export const rollCycle = (state, today = getTodayKey()) => {
  if (!isCycle(state)) return state;
  const plan = state.workoutPlan;
  const n = plan.steps.length;
  let pos = (plan.pos || 0) % n;
  let date = plan.date || today;
  if (date === today && plan.date) return state;
  const gap = Math.min(400, Math.max(0, daysBetween(date, today)));
  for (let i = 0; i < gap; i += 1) {
    const step = plan.steps[pos];
    const skipped = plan.restDate === date;
    if (!skipped && (isRest(step) || isStepDone(state, step, date))) pos = (pos + 1) % n;
    date = addDays(date, 1);
  }
  return { ...state, workoutPlan: { ...plan, pos, date: today } };
};

/** Previsão dos próximos dias (índice 0 = hoje), supondo que os treinos sejam feitos. */
export const cycleForecast = (state, days = 7, today = getTodayKey()) => {
  if (!isCycle(state)) return [];
  const plan = rollCycle(state, today).workoutPlan;
  const n = plan.steps.length;
  const resting = plan.restDate === today;
  return Array.from({ length: days }, (_, i) => {
    if (resting && i === 0) return REST;
    return plan.steps[((plan.pos || 0) + i - (resting ? 1 : 0)) % n];
  });
};

const weekday = (dateKey) => {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, m - 1, d).getDay();
};

/** Dias da semana (0-6), nos próximos 7 dias, em que o treino (ou 'cardio') cai no ciclo. */
export const cycleWeekdays = (state, key, today = getTodayKey()) =>
  cycleForecast(state, 7, today)
    .map((s, i) => ((key === 'cardio' ? s.cardio : s.routineId === key) ? weekday(addDays(today, i)) : null))
    .filter((d) => d !== null)
    .sort();

export const stepLabel = (step, routines) => {
  if (isRest(step)) return 'Folga';
  const name = step.routineId ? (routines || []).find((r) => r.id === step.routineId)?.name || 'Treino removido' : '';
  return [name, step.cardio ? 'Cárdio' : ''].filter(Boolean).join(' + ');
};

/** Mesmo formato de buildWidgetWeek (posição = dia da semana). */
export const cycleWidgetWeek = (state, today = getTodayKey()) => {
  const week = Array(7);
  cycleForecast(state, 7, today).forEach((step, i) => {
    const routine = (state.routines || []).find((r) => r.id === step.routineId);
    const count = routine?.exercises?.length || 0;
    const rest = isRest(step);
    week[weekday(addDays(today, i))] = {
      n: rest ? '' : stepLabel(step, state.routines),
      i: routine ? `${count} ${count === 1 ? 'exercício' : 'exercícios'}` : 'Cárdio',
      r: rest
    };
  });
  return week;
};
