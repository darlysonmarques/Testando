import { MAX_FINANCE_ENTRY_AMOUNT } from './sanitizers.js';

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
    out.push({
      id: String(d.id),
      name: String(d.name || 'Dívida').trim().slice(0, 40) || 'Dívida',
      originalAmount,
      installments,
      installmentAmount,
      interestRate: Number.isFinite(rate) && rate > 0 ? Number(Math.min(MAX_DEBT_RATE, rate).toFixed(2)) : 0,
      createdAt: ISO_DATE.test(String(d.createdAt || '')) ? d.createdAt : '',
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

export const getDebtsOverview = (finObj) => {
  const debts = normalizeDebts(finObj);
  const summaries = debts.map(getDebtSummary);
  const active = summaries.filter((s) => !s.done).length;
  const remaining = Number(summaries.reduce((acc, s) => acc + s.remaining, 0).toFixed(2));
  return { debts, active, remaining };
};
