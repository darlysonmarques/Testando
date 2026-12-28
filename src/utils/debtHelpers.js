import { MAX_FINANCE_ENTRY_AMOUNT } from './sanitizers.js';
import { clampDayToMonth } from './subscriptions.js';
import { getTodayKey, parseLocalDateKey } from './dates.js';
import { getFinanceCategoriesList } from './financeHelpers.js';

export const MAX_DEBT_INSTALLMENTS = 480;
export const MAX_DEBT_RATE = 99.99;
export const MAX_DEBTS = 50;

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/** Converte texto digitado ("1.234,56", "89,9") em número com 2 casas. Devolve null se inválido. */
export const parseMoneyText = (raw) => {
  let str = String(raw ?? '').trim().replace(/[^0-9.,]/g, '');
  if (!str) return null;
  if (str.includes(',')) str = str.replace(/\./g, '').replace(',', '.');
  const num = parseFloat(str);
  if (!Number.isFinite(num) || num <= 0) return null;
  return Number(Math.min(MAX_FINANCE_ENTRY_AMOUNT, num).toFixed(2));
};

const cleanMoney = (v) => {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? Number(Math.min(MAX_FINANCE_ENTRY_AMOUNT, n).toFixed(2)) : 0;
};

const normalizePayment = (p) => {
  if (!p || typeof p !== 'object' || !p.id) return null;
  const amount = cleanMoney(p.amount);
  if (amount <= 0) return null;
  return {
    id: String(p.id),
    amount,
    date: ISO_DATE.test(String(p.date || '')) ? p.date : '',
    entryId: p.entryId ? String(p.entryId) : ''
  };
};

/** Lê finances.debts com segurança (dados antigos, backups importados, valores corrompidos). */
export const normalizeDebts = (finObj) => {
  const list = Array.isArray(finObj?.debts) ? finObj.debts : [];
  const out = [];
  for (const d of list) {
    if (!d || typeof d !== 'object' || !d.id) continue;
    const originalAmount = cleanMoney(d.originalAmount);
    const installments = Math.min(MAX_DEBT_INSTALLMENTS, Math.max(1, Math.floor(Number(d.installments) || 1)));
    if (originalAmount <= 0) continue;
    const installmentAmount = cleanMoney(d.installmentAmount) || Number((originalAmount / installments).toFixed(2));
    const rate = Number(d.interestRate);
    const createdAt = ISO_DATE.test(String(d.createdAt || '')) ? d.createdAt : '';
    // Dívidas da etapa 1 não têm vencimento: usa o dia/mês em que foram cadastradas.
    const rawDay = Math.floor(Number(d.dueDay));
    const dueDay = rawDay >= 1 && rawDay <= 31 ? rawDay : (Number(createdAt.slice(8, 10)) || 10);
    const firstDueMonth = /^\d{4}-\d{2}$/.test(String(d.firstDueMonth || ''))
      ? d.firstDueMonth
      : (createdAt ? createdAt.slice(0, 7) : getTodayKey().slice(0, 7));
    out.push({
      id: String(d.id),
      name: String(d.name || 'Dívida').trim().slice(0, 40) || 'Dívida',
      originalAmount,
      installments,
      installmentAmount,
      interestRate: Number.isFinite(rate) && rate > 0 ? Number(Math.min(MAX_DEBT_RATE, rate).toFixed(2)) : 0,
      createdAt,
      dueDay,
      firstDueMonth,
      categoryId: d.categoryId ? String(d.categoryId) : 'essencial',
      payments: (Array.isArray(d.payments) ? d.payments : []).map(normalizePayment).filter(Boolean)
    });
  }
  return out.slice(0, MAX_DEBTS);
};

/** Totais de uma dívida: total a pagar, pago, restante, parcelas quitadas e progresso. */
export const getDebtSummary = (debt) => {
  const total = Number((debt.installmentAmount * debt.installments).toFixed(2));
  const paid = Number(debt.payments.reduce((acc, p) => acc + p.amount, 0).toFixed(2));
  const remaining = Math.max(0, Number((total - paid).toFixed(2)));
  const paidInstallments = debt.installmentAmount > 0
    ? Math.min(debt.installments, Math.floor((paid + 0.005) / debt.installmentAmount))
    : 0;
  const pct = total > 0 ? Math.min(100, Math.round((paid / total) * 100)) : 0;
  return {
    total,
    paid,
    remaining,
    paidInstallments,
    remainingInstallments: Math.max(0, debt.installments - paidInstallments),
    pct,
    done: remaining <= 0
  };
};



/** Remove o pagamento ligado a uma despesa, ou atualiza valor/data dele. */
export const syncDebtPayment = (debts, entry, patch = null) =>
  (Array.isArray(debts) ? debts : []).map((d) => {
    if (d.id !== entry.debtId) return d;
    const payments = Array.isArray(d.payments) ? d.payments : [];
    return {
      ...d,
      payments: patch
        ? payments.map((p) => (p.id === entry.debtPaymentId ? { ...p, ...patch } : p))
        : payments.filter((p) => p.id !== entry.debtPaymentId)
    };
  });

/** Registra um pagamento de parcela: cria a saída, ajusta o saldo e anota na dívida. */
export const applyDebtPayment = (state, debtId, { amount, date, paymentId }) => {
  const fin = state.finances && typeof state.finances === 'object' ? state.finances : { totalBalance: 0, entries: [] };
  const list = Array.isArray(fin.debts) ? fin.debts : [];
  const debt = normalizeDebts(fin).find((d) => d.id === debtId);
  if (!debt) return state;
  const summary = getDebtSummary(debt);
  const entries = Array.isArray(fin.entries) ? fin.entries : [];
  if (summary.done || entries.some((e) => e.debtPaymentId === paymentId)) return state;
  const value = amount || Math.min(debt.installmentAmount, summary.remaining);
  const entryId = 'fin_debt_' + paymentId;
  const known = getFinanceCategoriesList(fin).some((c) => c.id === debt.categoryId);
  const entry = {
    id: entryId,
    kind: 'expense',
    amount: value,
    title: `${debt.name} (parcela ${summary.paidInstallments + 1}/${debt.installments})`,
    expenseType: known ? debt.categoryId : 'essencial',
    priority: 'high',
    recurring: false,
    dueDate: '',
    alarmEnabled: false,
    alarmTime: '09:00',
    alarmAdvance: 'same_day',
    alarmLastFiredKey: '',
    paid: true,
    date,
    time: '12:00',
    createdAt: Date.now(),
    monthKey: date.slice(0, 7),
    debtId,
    debtPaymentId: paymentId
  };
  return {
    ...state,
    finances: {
      ...fin,
      totalBalance: Number(((Number(fin.totalBalance) || 0) - value).toFixed(2)),
      entries: [entry, ...entries],
      debts: list.map((d) =>
        d.id === debtId
          ? { ...d, payments: [...(Array.isArray(d.payments) ? d.payments : []), { id: paymentId, amount: value, date, entryId }] }
          : d
      )
    }
  };
};

// ---------- Cronograma, previsão e simulação (etapa 2) ----------

const monthIndexOf = (ym) => {
  const [y, m] = String(ym).split('-').map(Number);
  return y * 12 + (m - 1);
};

/** Soma `n` meses a um mês "AAAA-MM". */
export const addMonthsToKey = (ym, n) => {
  const idx = monthIndexOf(ym) + n;
  const y = Math.floor(idx / 12);
  return `${y}-${String((idx % 12) + 1).padStart(2, '0')}`;
};

/** Data de vencimento (AAAA-MM-DD) da parcela de número `k` (1 = primeira). */
export const getInstallmentDueDate = (debt, k) => {
  const ym = addMonthsToKey(debt.firstDueMonth, k - 1);
  const [y, m] = ym.split('-').map(Number);
  return clampDayToMonth(y, m - 1, debt.dueDay);
};

/** Quantas parcelas inteiras ainda faltam, contando parcela final menor. */
export const getRemainingInstallmentCount = (debt) => {
  const s = getDebtSummary(debt);
  if (s.done || debt.installmentAmount <= 0) return 0;
  return Math.max(1, Math.ceil(s.remaining / debt.installmentAmount - 0.005));
};

/** Próximo vencimento e previsão de quitação de uma dívida em aberto. */
export const getDebtSchedule = (debt) => {
  const s = getDebtSummary(debt);
  if (s.done) return { done: true, nextDueDate: '', nextInstallment: 0, remainingCount: 0, payoffDate: '' };
  const remainingCount = getRemainingInstallmentCount(debt);
  const nextInstallment = s.paidInstallments + 1;
  return {
    done: false,
    nextInstallment,
    nextDueDate: getInstallmentDueDate(debt, nextInstallment),
    remainingCount,
    payoffDate: getInstallmentDueDate(debt, s.paidInstallments + remainingCount)
  };
};

/** Valor que a dívida deve pesar no mês `monthKey` ("AAAA-MM"), pelo cronograma das parcelas em aberto. */
export const getDebtAmountForMonth = (debt, monthKey) => {
  const s = getDebtSummary(debt);
  if (s.done) return 0;
  const k = monthIndexOf(monthKey) - monthIndexOf(debt.firstDueMonth) + 1;
  const first = s.paidInstallments + 1;
  const count = getRemainingInstallmentCount(debt);
  if (k < first || k > s.paidInstallments + count) return 0;
  const isLast = k === s.paidInstallments + count;
  if (!isLast) return debt.installmentAmount;
  return Number(Math.min(debt.installmentAmount, s.remaining - (count - 1) * debt.installmentAmount).toFixed(2));
};

/** Total de parcelas de dívidas previstas para o mês, somando todas as dívidas. */
export const getDebtsForecastForMonth = (finObj, monthKey) =>
  Number(normalizeDebts(finObj).reduce((acc, d) => acc + getDebtAmountForMonth(d, monthKey), 0).toFixed(2));

/** Parcela fixa (tabela Price) para o valor, número de parcelas e juros (% ao mês) informados. */
export const calcInstallmentWithRate = (original, installments, ratePercent) => {
  const r = Number(ratePercent) / 100;
  if (!(r > 0)) return Number((original / installments).toFixed(2));
  const pmt = (original * r) / (1 - Math.pow(1 + r, -installments));
  return Number(Math.min(MAX_FINANCE_ENTRY_AMOUNT, pmt).toFixed(2));
};

/**
 * Simula pagar `extra` a mais por mês. Devolve meses até quitar, total pago, meses ganhos e economia
 * estimada. Com juros informado, recalcula o saldo mês a mês; sem juros, só encurta o prazo.
 */
export const simulateExtraPayment = (debt, extra) => {
  const s = getDebtSummary(debt);
  const add = Number(extra);
  if (s.done || !(add > 0)) return null;
  const baseCount = getRemainingInstallmentCount(debt);
  const pay = debt.installmentAmount + add;
  const r = debt.interestRate / 100;

  let months;
  let totalPaid;
  if (r > 0) {
    const k = s.paidInstallments;
    const g = Math.pow(1 + r, k);
    let balance = debt.originalAmount * g - (debt.installmentAmount * (g - 1)) / r;
    if (!(balance > 0)) balance = s.remaining;
    if (pay <= balance * r) return null;
    months = 0;
    totalPaid = 0;
    while (balance > 0.005 && months < 600) {
      balance += balance * r;
      const p = Math.min(pay, balance);
      balance -= p;
      totalPaid += p;
      months += 1;
    }
    if (balance > 0.005) return null;
  } else {
    months = Math.ceil(s.remaining / pay - 0.005);
    totalPaid = s.remaining;
  }
  totalPaid = Number(totalPaid.toFixed(2));
  return {
    months,
    monthsSaved: Math.max(0, baseCount - months),
    totalPaid,
    savings: Math.max(0, Number((s.remaining - totalPaid).toFixed(2))),
    payoffDate: getInstallmentDueDate(debt, s.paidInstallments + months)
  };
};

// ---------- Atraso e relatório comparativo (etapa 3) ----------

/** Parcela em atraso: o próximo vencimento em aberto já passou. */
export const getDebtOverdue = (debt, todayKey = getTodayKey()) => {
  const sched = getDebtSchedule(debt);
  if (sched.done || !sched.nextDueDate || sched.nextDueDate >= todayKey) {
    return { overdue: false, daysLate: 0, amount: 0 };
  }
  const due = parseLocalDateKey(sched.nextDueDate);
  const today = parseLocalDateKey(todayKey);
  const daysLate = due && today ? Math.max(1, Math.round((today.getTime() - due.getTime()) / 86400000)) : 1;
  const amount = Math.min(debt.installmentAmount, getDebtSummary(debt).remaining);
  return { overdue: true, daysLate, amount: Number(amount.toFixed(2)) };
};

/** Total pago em dívidas no mês "AAAA-MM", pela data de cada pagamento. */
export const getDebtPaidInMonth = (finObj, monthKey) =>
  Number(
    normalizeDebts(finObj)
      .reduce((acc, d) => acc + d.payments.filter((p) => p.date.startsWith(monthKey)).reduce((a, p) => a + p.amount, 0), 0)
      .toFixed(2)
  );

export const getDebtsOverview = (finObj, todayKey = getTodayKey()) => {
  const debts = normalizeDebts(finObj);
  const summaries = debts.map(getDebtSummary);
  const active = summaries.filter((s) => !s.done).length;
  const remaining = Number(summaries.reduce((acc, s) => acc + s.remaining, 0).toFixed(2));
  const overdueList = debts.map((d) => getDebtOverdue(d, todayKey)).filter((o) => o.overdue);
  const overdueCount = overdueList.length;
  const overdueAmount = Number(overdueList.reduce((acc, o) => acc + o.amount, 0).toFixed(2));
  const thisMonth = todayKey.slice(0, 7);
  const paidThisMonth = getDebtPaidInMonth(finObj, thisMonth);
  const paidPrevMonth = getDebtPaidInMonth(finObj, addMonthsToKey(thisMonth, -1));
  return { debts, active, remaining, overdueCount, overdueAmount, paidThisMonth, paidPrevMonth };
};
