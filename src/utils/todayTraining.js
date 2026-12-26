import { cycleForecast, isCycle, isRest, stepLabel } from './cycle.js';
import { isTrainingDay } from './trainingDays.js';
import { getTodayKey } from './dates.js';

/** O que a agenda marca para hoje: { label, routine }. label 'Folga' quando é dia de descanso. */
export const todayTraining = (state, now = new Date()) => {
  const routines = (state.routines || []).filter(Boolean);
  const selected = routines.find((r) => r.id === state.selectedRoutineId) || null;
  if (isCycle(state)) {
    const step = cycleForecast(state, 1, getTodayKey(now))[0];
    return {
      label: isRest(step) ? 'Folga' : stepLabel(step, routines),
      routine: routines.find((r) => r.id === step.routineId) || null
    };
  }
  if (!routines.length) return { label: '', routine: null };
  const dow = now.getDay();
  const list = routines.filter((r) => isTrainingDay(r.days, dow));
  const routine = list.find((r) => r.id === selected?.id) || list[0] || null;
  if (routine) return { label: routine.name, routine };
  const cardio = Array.isArray(state.cardioDays) && state.cardioDays.includes(dow);
  return { label: cardio ? 'Cárdio' : 'Folga', routine: null };
};
