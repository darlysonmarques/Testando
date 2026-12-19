import assert from 'node:assert/strict';
import { buildBillReminderPlan } from '../src/utils/billReminders.js';

const at = (y, m, d, h = 8) => new Date(y, m - 1, d, h, 0, 0, 0).getTime();
const notice = (y, m, d) => new Date(y, m - 1, d, 9, 0, 0, 0).getTime();

// "Agora": 10/12/2026 08:00
const NOW = at(2026, 12, 10);

const baseState = {
  subscriptions: [
    { id: 's1', name: 'Netflix', amount: 39.9, billingDay: 12, active: true },
    { id: 's2', name: 'Spotify', amount: 21.9, billingDay: 12, active: false }
  ],
  subscriptionPayments: {},
  finances: {
    entries: [
      { id: 'f1', kind: 'expense', title: 'Aluguel', amount: 1500, dueDate: '2026-12-15', paid: false },
      { id: 'f2', kind: 'expense', title: 'Luz', amount: 120, dueDate: '2026-12-20', paid: true },
      { id: 'f3', kind: 'expense', title: 'Água', amount: 80, dueDate: '2026-12-22', paid: false, alarmEnabled: true, alarmAdvance: '1_day_before' },
      { id: 'f4', kind: 'expense', title: 'Sem data', amount: 30, dueDate: '', paid: true },
      { id: 'f5', kind: 'income', title: 'Salário', amount: 3000, dueDate: '2026-12-14', paid: false },
      { id: 'f6', kind: 'expense', title: 'Netflix', amount: 39.9, dueDate: '2026-12-12', paid: false, subscriptionId: 'sX' }
    ]
  }
};

// 1) assinatura ativa: aviso em 11/12 às 09:00; pausada e conta ligada a assinatura não geram aviso
let plan = buildBillReminderPlan(baseState, NOW);
const sub = plan.filter((p) => p.kind === 'subscription');
assert.equal(sub.length, 2, 'assinatura ativa gera o vencimento atual e o seguinte');
assert.equal(sub[0].notifyAt, notice(2026, 12, 11));
assert.equal(sub[0].dueDate, '2026-12-12');
assert.equal(sub[1].dueDate, '2027-01-12');
assert.ok(sub[0].title.includes('Netflix'));
assert.ok(!plan.some((p) => p.title.includes('Spotify')), 'assinatura pausada não avisa');

// 2) contas: só a não paga, de despesa, sem alarme próprio "1 dia antes"
const bills = plan.filter((p) => p.kind === 'bill');
assert.equal(bills.length, 1);
assert.equal(bills[0].title, 'Aluguel vence amanhã');
assert.equal(bills[0].notifyAt, notice(2026, 12, 14));

// 3) assinatura paga neste mês: pula para o mês seguinte
const paid = {
  ...baseState,
  subscriptionPayments: { 's1:2026-12': { paid: true, periodKey: '2026-12', subscriptionId: 'sX' } }
};
plan = buildBillReminderPlan(paid, NOW).filter((p) => p.kind === 'subscription');
assert.equal(plan[0].dueDate, '2027-01-12');

// 4) aviso do dia anterior que já passou (vence amanhã e já são 15h do dia anterior) não é agendado
const late = buildBillReminderPlan(baseState, at(2026, 12, 11, 15)).filter((p) => p.kind === 'subscription');
assert.ok(late.every((p) => p.dueDate !== '2026-12-12'));

// 5) conta recorrente vencida rola para o mês seguinte
const recurring = {
  subscriptions: [],
  finances: { entries: [{ id: 'r1', kind: 'expense', title: 'Internet', amount: 100, dueDate: '2026-11-05', paid: false, recurring: true }] }
};
const rec = buildBillReminderPlan(recurring, NOW);
assert.equal(rec.length, 1);
assert.equal(rec[0].dueDate, '2027-01-05');
assert.ok(rec[0].notifyAt > NOW);

// 6) limite de avisos
const many = {
  subscriptions: [],
  finances: { entries: Array.from({ length: 100 }, (_, i) => ({ id: 'm' + i, kind: 'expense', title: 'C' + i, amount: 1, dueDate: '2026-12-20', paid: false })) }
};
assert.equal(buildBillReminderPlan(many, NOW).length, 60);

// 7) dívida em aberto: aviso no dia anterior da próxima parcela e da seguinte
const debtState = {
  subscriptions: [],
  finances: {
    entries: [],
    debts: [
      { id: 'd1', name: 'Cartão', originalAmount: 300, installments: 3, installmentAmount: 100, dueDay: 15, firstDueMonth: '2026-12', createdAt: '2026-12-01', payments: [] },
      { id: 'd2', name: 'Quitada', originalAmount: 100, installments: 1, installmentAmount: 100, dueDay: 20, firstDueMonth: '2026-12', createdAt: '2026-12-01', payments: [{ id: 'p', amount: 100, date: '2026-12-02' }] }
    ]
  }
};
const dplan = buildBillReminderPlan(debtState, NOW).filter((p) => p.kind === 'debt');
assert.equal(dplan.length, 2, 'dívida em aberto avisa a próxima e a seguinte; quitada não avisa');
assert.equal(dplan[0].dueDate, '2026-12-15');
assert.equal(dplan[0].notifyAt, notice(2026, 12, 14));
assert.equal(dplan[0].title, 'Cartão vence amanhã');
assert.ok(dplan[0].body.includes('Parcela 1/3'));
assert.equal(dplan[1].dueDate, '2027-01-15');

console.log('bill-reminders: ok');
