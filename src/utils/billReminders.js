import { parseLocalDateKey, getTodayKey } from './dates.js';
import {
  buildOccurrenceId,
  clampDayToMonth,
  computeSubscriptionCycleInfo,
  findMatchingFinanceEntry
} from './subscriptions.js';
import { getDebtSchedule, getDebtSummary, getInstallmentDueDate, normalizeDebts } from './debtHelpers.js';

export const BILL_REMINDER_HOUR = 9;
export const BILL_REMINDER_MAX = 60;

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const formatMoney = (val) =>
  Number(val || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

const formatDueShort = (dateKey) => {
  const [, m, d] = String(dateKey).split('-');
  return `${d}/${m}`;
};

// Instante do aviso: o dia anterior ao vencimento, na hora configurada.
const getNoticeMillis = (dueDateKey, hour = BILL_REMINDER_HOUR) => {
  const d = parseLocalDateKey(dueDateKey);
  if (!d) return null;
  d.setDate(d.getDate() - 1);
  d.setHours(hour, 0, 0, 0);
  return d.getTime();
};

const nextMonthDueDate = (dueDateKey, billingDay) => {
  const d = parseLocalDateKey(dueDateKey);
  if (!d) return '';
  const next = new Date(d.getFullYear(), d.getMonth() + 1, 1);
  return clampDayToMonth(next.getFullYear(), next.getMonth(), billingDay);
};

/**
 * Monta a lista de avisos "vence amanhã" para assinaturas e contas.
 * Função pura: não toca em notificações nem em estado.
 */
export const buildBillReminderPlan = (state, nowMs = Date.now(), hour = BILL_REMINDER_HOUR) => {
  const plan = [];
  const todayKey = getTodayKey(new Date(nowMs));
  const subs = Array.isArray(state?.subscriptions) ? state.subscriptions : [];
  const entries = Array.isArray(state?.finances?.entries) ? state.finances.entries : [];
  const paidMap =
    state?.subscriptionPayments && typeof state.subscriptionPayments === 'object'
      ? state.subscriptionPayments
      : {};

  // Assinaturas ativas: próximo vencimento em aberto e o seguinte
  // (cobre o caso de o app ficar um mês sem ser aberto).
  subs.forEach((sub) => {
    if (!sub || !sub.id || sub.active === false) return;
    const cycle = computeSubscriptionCycleInfo(sub, state, todayKey);
    const billingDay = Number(sub.billingDay) || 10;
    const candidates = [];
    if (!cycle.isPaidForNextPeriod) candidates.push(cycle.nextDueDate);
    const following = nextMonthDueDate(cycle.nextDueDate, billingDay);
    if (following) {
      const occId = buildOccurrenceId(sub.id, following.slice(0, 7));
      const isPaid = Boolean(
        paidMap[occId]?.paid ||
          findMatchingFinanceEntry(entries, sub, occId, following.slice(0, 7))?.paid
      );
      if (!isPaid) candidates.push(following);
    }
    candidates.forEach((dueDate) => {
      const notifyAt = getNoticeMillis(dueDate, hour);
      if (!notifyAt || notifyAt <= nowMs) return;
      const name = String(sub.name || 'Assinatura').trim() || 'Assinatura';
      plan.push({
        key: `sub:${sub.id}:${dueDate}`,
        kind: 'subscription',
        dueDate,
        ref: { kind: 'subscription', id: sub.id, dueDate },
        notifyAt,
        title: `${name} vence amanhã`,
        body: `Assinatura de ${formatMoney(sub.amount)} • vencimento ${formatDueShort(dueDate)}`
      });
    });
  });

  // Dívidas em aberto: próxima parcela e a seguinte (se houver), com aviso no dia anterior.
  normalizeDebts(state?.finances).forEach((debt) => {
    const sched = getDebtSchedule(debt);
    if (sched.done) return;
    const name = String(debt.name || 'Dívida').trim() || 'Dívida';
    const summary = getDebtSummary(debt);
    for (let i = 0; i < Math.min(2, sched.remainingCount); i += 1) {
      const k = sched.nextInstallment + i;
      const dueDate = getInstallmentDueDate(debt, k);
      const notifyAt = getNoticeMillis(dueDate, hour);
      if (!notifyAt || notifyAt <= nowMs) continue;
      const amount = Math.min(debt.installmentAmount, summary.remaining - i * debt.installmentAmount);
      plan.push({
        key: `debt:${debt.id}:${dueDate}`,
        kind: 'debt',
        dueDate,
        ref: { kind: 'debt', id: debt.id, installment: k },
        notifyAt,
        title: `${name} vence amanhã`,
        body: `Parcela ${k}/${debt.installments} de ${formatMoney(amount)} • vencimento ${formatDueShort(dueDate)}`
      });
    }
  });

  // Contas (despesas com vencimento, ainda não pagas). Ficam de fora:
  // as ligadas a assinatura (já cobertas acima) e as que já têm alarme
  // "1 dia antes" próprio, para o usuário não receber dois avisos.
  entries.forEach((entry) => {
    if (!entry || entry.kind !== 'expense' || entry.paid) return;
    if (entry.subscriptionId || entry.occurrenceId) return;
    if (!DATE_RE.test(entry.dueDate || '')) return;
    if (entry.alarmEnabled && entry.alarmAdvance === '1_day_before') return;

    let dueDate = entry.dueDate;
    let notifyAt = getNoticeMillis(dueDate, hour);
    if (notifyAt && notifyAt <= nowMs && entry.recurring) {
      const d = parseLocalDateKey(dueDate);
      for (let i = 0; d && i < 24 && notifyAt <= nowMs; i += 1) {
        d.setMonth(d.getMonth() + 1);
        dueDate = getTodayKey(d);
        notifyAt = getNoticeMillis(dueDate, hour);
      }
    }
    if (!notifyAt || notifyAt <= nowMs) return;
    const name = String(entry.title || '').trim() || 'Conta';
    plan.push({
      key: `fin:${entry.id}:${dueDate}`,
      kind: 'bill',
      dueDate,
      // Mês futuro de conta recorrente não tem lançamento próprio: sem "Paguei".
      ref: dueDate === entry.dueDate ? { kind: 'bill', id: entry.id } : null,
      notifyAt,
      title: `${name} vence amanhã`,
      body: `Conta de ${formatMoney(entry.amount)} • vencimento ${formatDueShort(dueDate)}`
    });
  });

  plan.sort((a, b) => a.notifyAt - b.notifyAt || a.key.localeCompare(b.key));
  return plan.slice(0, BILL_REMINDER_MAX);
};
