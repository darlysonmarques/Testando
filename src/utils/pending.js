import { getTodayKey } from './dates.js';
import { computeSubscriptionCycleInfo } from './subscriptions.js';
import { getDebtSchedule, getInstallmentDueDate, normalizeDebts } from './debtHelpers.js';
import { isTodoForToday, isTodoOverdue } from './todoHelpers.js';
import { isTrainingDay } from './trainingDays.js';
import { cycleForecast, isCycle } from './cycle.js';
import { getBudgetRows } from './budgetHelpers.js';
import {
  evaluateSelfCareItemForDate,
  getGroomStatus,
  normalizeSelfCareGroomItems,
  normalizeSelfCareGroomLogs
} from './selfcare.js';

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const WATER_TOLERANCE_ML = 250;

const money = (v) => Number(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const shortDate = (key) => key.split('-').reverse().slice(0, 2).join('/');
const toMinutes = (hhmm, fallback) => {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(hhmm || ''));
  return m ? Number(m[1]) * 60 + Number(m[2]) : fallback;
};

// Água volta em 1 hora; o restante volta amanhã. Aproveita para descartar adiamentos vencidos.
export const addSnooze = (snoozes, item, now = new Date()) => {
  const until = item.type === 'water'
    ? now.getTime() + 3600000
    : new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).getTime();
  const active = Object.entries(snoozes || {}).filter(([, t]) => t > now.getTime());
  return { ...Object.fromEntries(active), [item.key]: until };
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
  const upcoming = [];
  const tomorrow = getTodayKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1));

  const addBill = (item, dueDate) => {
    if (!DATE_RE.test(dueDate || '') || dueDate > tomorrow) return;
    const isLate = dueDate < today;
    const isTomorrow = dueDate === tomorrow;
    const when = isLate ? 'venceu em ' + shortDate(dueDate) : isTomorrow ? 'vence amanhã' : 'vence hoje';
    (isLate ? late : isTomorrow ? upcoming : due).push({
      ...item,
      dueDate,
      detail: `${money(item.amount)} • ${when}`,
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
      { key: 'debt_' + debt.id, type: 'debt', refId: debt.id, title: debt.name || 'Dívida', amount: debt.installmentAmount },
      getInstallmentDueDate(debt, sched.nextInstallment)
    );
  });

  (state.todos || []).forEach((t) => {
    if (!t || t.completed) return;
    const isLate = isTodoOverdue(t);
    const isToday = isTodoForToday(t, today, now);
    const isTomorrow = !isLate && !isToday && t.dueDate === tomorrow;
    if (!isLate && !isToday && !isTomorrow) return;
    const when = [t.dueDate && t.dueDate !== today && !isTomorrow ? shortDate(t.dueDate) : '', t.dueTime || ''].filter(Boolean).join(' • ');
    (isLate ? late : isTomorrow ? upcoming : due).push({
      key: 'todo_' + t.id,
      type: 'todo',
      refId: t.id,
      title: t.title || 'Tarefa',
      detail: 'Tarefa' + (when ? ' • ' + when : ''),
      route: 'tasks'
    });
  });

  if (!state.workoutCompletedToday && !hasActiveSession) {
    const cycleStep = isCycle(state) ? cycleForecast(state, 1, getTodayKey(now))[0] : null;
    const routines = (state.routines || []).filter((r) => r && (cycleStep ? r.id === cycleStep.routineId : isTrainingDay(r.days, now.getDay())));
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

  const doneRoutines = state.selfCareLogs?.[today] || [];
  (state.selfCareItems || []).forEach((item) => {
    if (!item?.id || doneRoutines.includes(item.id) || !evaluateSelfCareItemForDate(item, today).isScheduled) return;
    due.push({ key: 'routine_' + item.id, type: 'routine', refId: item.id, title: item.title || item.name || 'Rotina', detail: 'Rotina de autocuidado', route: 'selfcare' });
  });

  const groomLogs = normalizeSelfCareGroomLogs(state.selfCareGroomLogs);
  normalizeSelfCareGroomItems(state.selfCareGroomItems).forEach((item) => {
    const status = getGroomStatus(item, groomLogs, today);
    const isTomorrow = status.state === 'soon' && status.daysUntilDue === 1;
    if (status.state !== 'overdue' && status.state !== 'today' && !isTomorrow) return;
    (status.state === 'overdue' ? late : isTomorrow ? upcoming : due).push({
      key: 'groom_' + item.id, type: 'groom', refId: item.id, title: item.title, dueDate: status.dueKey,
      detail: 'Cuidado pessoal • ' + status.label.toLowerCase(), route: 'selfcare'
    });
  });

  const weightAt = Number(state.weightReminder7d?.enabled && state.weightReminder7d.nextReminderAt) || 0;
  if (weightAt) {
    const weightDay = getTodayKey(new Date(weightAt));
    if (weightDay <= today) {
      (weightDay < today ? late : due).push({ key: 'weight', type: 'weight', title: 'Atualizar peso', dueDate: weightDay, detail: 'Lembrete semanal', route: 'profile' });
    }
  }

  getBudgetRows(state.finances?.entries, today.slice(0, 7), state.finances).forEach((row) => {
    if (row.level === 'ok') return;
    attention.push({
      key: `budget_${row.id}_${row.level}`, type: 'budget', refId: row.id, title: row.label,
      detail: (row.level === 'over' ? 'Orçamento estourado' : 'Orçamento quase no limite') + ` • ${row.pct}% usado`,
      route: 'finance'
    });
  });

  late.sort((a, b) => String(a.dueDate || '').localeCompare(String(b.dueDate || '')));
  // Itens adiados saem das listas e do número do sino até o prazo vencer.
  const snoozes = state.pendingSnoozes || {};
  const visible = (list) => list.filter((i) => !(snoozes[i.key] > now.getTime()));
  const shownLate = visible(late);
  const shownDue = visible(due);
  const shownAttention = visible(attention);
  const shownUpcoming = visible(upcoming);
  const snoozedCount = late.length + due.length + attention.length + upcoming.length
    - shownLate.length - shownDue.length - shownAttention.length - shownUpcoming.length;
  // "Amanhã" é só antecipação: não entra no número do sino.
  return { late: shownLate, due: shownDue, attention: shownAttention, upcoming: shownUpcoming, snoozedCount, count: shownLate.length + shownDue.length };
};
