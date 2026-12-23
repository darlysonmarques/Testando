import { getTodayKey } from './dates.js';
import { computeSubscriptionCycleInfo } from './subscriptions.js';
import { getDebtSchedule, getInstallmentDueDate, normalizeDebts } from './debtHelpers.js';
import { isTodoForToday, isTodoOverdue } from './todoHelpers.js';
import { isTrainingDay } from './trainingDays.js';

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const WATER_TOLERANCE_ML = 250;

const money = (v) => Number(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const shortDate = (key) => key.split('-').reverse().slice(0, 2).join('/');
const toMinutes = (hhmm, fallback) => {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(hhmm || ''));
  return m ? Number(m[1]) * 60 + Number(m[2]) : fallback;
};

/**
 * Pendências calculadas a partir do estado atual (nada é guardado):
 * resolveu na tela de origem ou aqui, o item some sozinho.
 */
export const buildPending = (state, { now = new Date(), hasActiveSession = false } = {}) => {
  const today = getTodayKey(now);
  const late = [];
  const due = [];
  const attention = [];

  const addBill = (item, dueDate) => {
    if (!DATE_RE.test(dueDate || '') || dueDate > today) return;
    const isLate = dueDate < today;
    (isLate ? late : due).push({
      ...item,
      dueDate,
      detail: `${money(item.amount)} • ${isLate ? 'venceu em ' + shortDate(dueDate) : 'vence hoje'}`,
      route: 'finance'
    });
  };

  (state.finances?.entries || []).forEach((e) => {
    // Lançamentos ligados a assinaturas entram pelo ciclo da assinatura, abaixo.
    if (!e || e.kind !== 'expense' || e.paid || e.subscriptionId || e.occurrenceId || e.debtId) return;
    addBill({ key: 'bill_' + e.id, type: 'bill', refId: e.id, title: e.title || 'Conta', amount: e.amount }, e.dueDate);
  });

  (state.subscriptions || []).forEach((sub) => {
    if (!sub?.id || sub.active === false) return;
    const cycle = computeSubscriptionCycleInfo(sub, state, today);
    if (cycle.isPaidForNextPeriod) return;
    addBill(
      { key: 'sub_' + sub.id, type: 'subscription', refId: sub.id, periodKey: cycle.nextPeriodKey, title: sub.name || 'Assinatura', amount: sub.amount },
      cycle.nextDueDate
    );
  });

  normalizeDebts(state.finances).forEach((debt) => {
    const sched = getDebtSchedule(debt);
    if (sched.done) return;
    addBill(
      { key: 'debt_' + debt.id, type: 'debt', title: debt.name || 'Dívida', amount: debt.installmentAmount },
      getInstallmentDueDate(debt, sched.nextInstallment)
    );
  });

  (state.todos || []).forEach((t) => {
    if (!t || t.completed) return;
    const isLate = isTodoOverdue(t);
    if (!isLate && !isTodoForToday(t, today, now)) return;
    const when = [t.dueDate && t.dueDate !== today ? shortDate(t.dueDate) : '', t.dueTime || ''].filter(Boolean).join(' • ');
    (isLate ? late : due).push({
      key: 'todo_' + t.id,
      type: 'todo',
      refId: t.id,
      title: t.title || 'Tarefa',
      detail: 'Tarefa' + (when ? ' • ' + when : ''),
      route: 'tasks'
    });
  });

  if (!state.workoutCompletedToday && !hasActiveSession) {
    const routines = (state.routines || []).filter((r) => r && isTrainingDay(r.days, now.getDay()));
    const routine = routines.find((r) => r.id === state.selectedRoutineId) || routines[0];
    if (routine) {
      due.push({ key: 'workout_' + routine.id, type: 'workout', refId: routine.id, title: routine.name || 'Treino', detail: 'Treino de hoje', route: 'workout' });
    }
  }

  // Água: compara o consumo com o esperado para este horário, dentro da janela dos lembretes.
  const start = toMinutes(state.hydrationReminder?.startTime, 7 * 60);
  const end = toMinutes(state.hydrationReminder?.endTime, 22 * 60);
  const goal = Number(state.waterGoal) || 0;
  if (goal > 0 && end > start) {
    const elapsed = Math.min(1, Math.max(0, (now.getHours() * 60 + now.getMinutes() - start) / (end - start)));
    const total = state.waterDate === today ? (state.waterLogs || []).reduce((acc, l) => acc + (Number(l.amountMl) || 0), 0) : 0;
    const behind = Math.round(goal * elapsed - total);
    if (behind >= WATER_TOLERANCE_ML) {
      attention.push({ key: 'water', type: 'water', title: 'Água abaixo do ritmo', detail: `${total} de ${goal} ml • faltam ${behind} ml para o esperado agora`, route: 'water' });
    }
  }

  late.sort((a, b) => String(a.dueDate || '').localeCompare(String(b.dueDate || '')));
  return { late, due, attention, count: late.length + due.length };
};
