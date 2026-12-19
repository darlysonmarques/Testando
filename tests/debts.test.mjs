import assert from 'node:assert/strict';
import {
  calcInstallmentWithRate,
  getDebtAmountForMonth,
  getDebtOverdue,
  getDebtPaidInMonth,
  getDebtSchedule,
  getDebtSummary,
  getDebtsForecastForMonth,
  getDebtsOverview,
  normalizeDebts,
  parseMoneyText,
  simulateExtraPayment
} from '../src/utils/debtHelpers.js';

assert.equal(parseMoneyText('1.234,56'), 1234.56);
assert.equal(parseMoneyText('89,9'), 89.9);
assert.equal(parseMoneyText('0'), null);
assert.equal(parseMoneyText('abc'), null);

const fin = {
  debts: [
    { id: 'd1', name: 'Cartão', originalAmount: 1200, installments: 12, installmentAmount: 100,
      payments: [{ id: 'p1', amount: 100, date: '2026-12-01' }, { id: 'p2', amount: 150, date: '2026-12-10' }] },
    { id: 'd2', name: 'Moto', originalAmount: 600, installments: 3, payments: [] },
    { id: 'lixo', originalAmount: -5 },
    null
  ]
};
const list = normalizeDebts(fin);
assert.equal(list.length, 2);
assert.equal(list[1].installmentAmount, 200); // original / parcelas quando não informada

const s = getDebtSummary(list[0]);
assert.equal(s.total, 1200);
assert.equal(s.paid, 250);
assert.equal(s.remaining, 950);
assert.equal(s.paidInstallments, 2);
assert.equal(s.remainingInstallments, 10);
assert.equal(s.pct, 21);
assert.equal(s.done, false);

const quitada = getDebtSummary({ ...list[1], payments: [{ id: 'x', amount: 700, date: '' }] });
assert.equal(quitada.remaining, 0);
assert.equal(quitada.done, true);
assert.equal(quitada.pct, 100);

const ov = getDebtsOverview(fin);
assert.equal(ov.active, 2);
assert.equal(ov.remaining, 1550);
assert.deepEqual(normalizeDebts({}), []);

// ---- Etapa 2: vencimento, previsão de quitação, previsão mensal e simulação ----
const legacy = normalizeDebts({ debts: [{ id: 'l', name: 'Antiga', originalAmount: 100, installments: 2, createdAt: '2026-12-03', payments: [] }] })[0];
assert.equal(legacy.dueDay, 3, 'dívida da etapa 1 usa o dia do cadastro');
assert.equal(legacy.firstDueMonth, '2026-12');

const d = normalizeDebts({ debts: [{ id: 'd', name: 'Cartão', originalAmount: 1200, installments: 12, installmentAmount: 100,
  dueDay: 5, firstDueMonth: '2026-10', createdAt: '2026-10-01',
  payments: [{ id: 'p1', amount: 100, date: '2026-10-05' }, { id: 'p2', amount: 150, date: '2026-11-05' }] }] })[0];
const sched = getDebtSchedule(d);
assert.equal(sched.nextInstallment, 3);
assert.equal(sched.nextDueDate, '2026-12-05');
assert.equal(sched.remainingCount, 10);
assert.equal(sched.payoffDate, '2027-09-05');
assert.equal(getDebtSchedule({ ...d, payments: [{ id: 'x', amount: 1200, date: '' }] }).done, true);

assert.equal(getDebtAmountForMonth(d, '2026-11'), 0, 'parcelas já cobertas não entram');
assert.equal(getDebtAmountForMonth(d, '2027-01'), 100);
assert.equal(getDebtAmountForMonth(d, '2027-09'), 50, 'última parcela é o que sobra');
assert.equal(getDebtAmountForMonth(d, '2027-10'), 0);
assert.equal(getDebtsForecastForMonth({ debts: [d, d] }, '2027-01'), 200);
assert.equal(getDebtsForecastForMonth({}, '2027-01'), 0);

// dia 31 em mês curto vence no último dia
const d31 = { ...d, dueDay: 31, firstDueMonth: '2027-02', payments: [] };
assert.equal(getDebtSchedule(d31).nextDueDate, '2027-02-28');

assert.equal(calcInstallmentWithRate(1000, 12, 0), 83.33);
assert.equal(calcInstallmentWithRate(1000, 12, 2), 94.56);

const simNoRate = simulateExtraPayment(d, 100);
assert.equal(simNoRate.months, 5);
assert.equal(simNoRate.monthsSaved, 5);
assert.equal(simNoRate.savings, 0);
assert.equal(simNoRate.payoffDate, '2027-04-05');
assert.equal(simulateExtraPayment(d, 0), null);

const withRate = normalizeDebts({ debts: [{ id: 'r', name: 'Empréstimo', originalAmount: 1000, installments: 12, installmentAmount: 94.56,
  interestRate: 2, dueDay: 10, firstDueMonth: '2026-12', createdAt: '2026-12-01', payments: [] }] })[0];
const simRate = simulateExtraPayment(withRate, 100);
assert.ok(simRate.months < 12 && simRate.monthsSaved > 0, 'extra encurta o prazo');
assert.ok(simRate.savings > 0, 'extra economiza juros');
assert.equal(simulateExtraPayment({ ...withRate, interestRate: 99 }, 1), null, 'parcela que não cobre os juros não converge');


// ---- Etapa 3: atraso e comparativo de pagamentos ----
const late = getDebtOverdue(d, '2026-12-10');
assert.equal(late.overdue, true);
assert.equal(late.daysLate, 5);
assert.equal(late.amount, 100);
assert.equal(getDebtOverdue(d, '2026-12-05').overdue, false, 'no dia do vencimento ainda não está atrasada');
assert.equal(getDebtOverdue(d, '2026-12-01').overdue, false);
assert.equal(getDebtOverdue({ ...d, payments: [{ id: 'x', amount: 1200, date: '' }] }, '2030-01-01').overdue, false, 'quitada nunca atrasa');

assert.equal(getDebtPaidInMonth({ debts: [d] }, '2026-11'), 150);
assert.equal(getDebtPaidInMonth({ debts: [d] }, '2026-12'), 0);
const ov2 = getDebtsOverview({ debts: [d] }, '2026-12-10');
assert.equal(ov2.overdueCount, 1);
assert.equal(ov2.overdueAmount, 100);
assert.equal(ov2.paidThisMonth, 0);
assert.equal(ov2.paidPrevMonth, 150);
assert.equal(getDebtsOverview({ debts: [d] }, '2026-12-01').overdueCount, 0);

console.log('debts.test.mjs OK');
