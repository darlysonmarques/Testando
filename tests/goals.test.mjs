import assert from 'node:assert/strict';
import {
  applyGoalContribution,
  getGoalSummary,
  getGoalsOverview,
  normalizeGoals,
  removeGoal,
  removeGoalContribution
} from '../src/utils/goalHelpers.js';

// A data de "hoje" é sempre injetada: o teste não depende do relógio da máquina.
const TODAY = '2026-12-19';

// --- normalização: dados corrompidos não quebram ---
assert.deepEqual(normalizeGoals(undefined), []);
assert.deepEqual(normalizeGoals({ goals: 'x' }), []);
const messy = normalizeGoals({
  goals: [
    null,
    { id: 'a' },
    { id: 'b', name: 'Celular', targetAmount: -5 },
    { id: 'c', name: '  Reserva  ', targetAmount: '1000', deadline: 'lixo', contributions: [{ id: 'x', amount: 'abc' }, { id: 'y', amount: 50, date: '2026-12-01' }, null] }
  ]
});
assert.equal(messy.length, 1);
assert.equal(messy[0].name, 'Reserva');
assert.equal(messy[0].deadline, '');
assert.equal(messy[0].contributions.length, 1);

// --- resumo: progresso, quanto falta e quanto guardar por mês ---
const goal = { id: 'g1', name: 'Celular', targetAmount: 1200, deadline: '2027-06-19', createdAt: TODAY, contributions: [{ id: 'c1', amount: 300, date: TODAY, fromBalance: false }] };
let s = getGoalSummary(goal, TODAY);
assert.equal(s.saved, 300);
assert.equal(s.remaining, 900);
assert.equal(s.pct, 25);
assert.equal(s.done, false);
assert.equal(s.overdue, false);
assert.equal(s.monthsLeft, 6, '6 meses até 19/06/2027');
assert.equal(s.monthlyNeeded, 150);

// sem prazo: não calcula valor mensal
s = getGoalSummary({ ...goal, deadline: '' }, TODAY);
assert.equal(s.hasDeadline, false);
assert.equal(s.monthlyNeeded, null);

// prazo no mesmo dia: 1 mês no mínimo (nunca divide por zero)
s = getGoalSummary({ ...goal, deadline: TODAY }, TODAY);
assert.equal(s.monthsLeft, 1);
assert.equal(s.monthlyNeeded, 900);

// prazo vencido e meta não concluída
s = getGoalSummary({ ...goal, deadline: '2026-12-01' }, TODAY);
assert.equal(s.overdue, true);
assert.equal(s.monthlyNeeded, 900);

// meta concluída: não fica "atrasada" e passa de 100% só visualmente
s = getGoalSummary({ ...goal, deadline: '2026-12-01', contributions: [{ id: 'c', amount: 1500, date: TODAY }] }, TODAY);
assert.equal(s.done, true);
assert.equal(s.overdue, false);
assert.equal(s.pct, 100);
assert.equal(s.remaining, 0);

// --- aportes: controle à parte (padrão) x descontar do saldo ---
let fin = { totalBalance: 1000, entries: [], goals: [{ ...goal, contributions: [] }] };
const before = fin.entries;
fin = applyGoalContribution(fin, 'g1', { id: 'a1', amount: 200, date: TODAY, fromBalance: false });
assert.equal(fin.totalBalance, 1000, 'aporte comum não mexe no saldo');
fin = applyGoalContribution(fin, 'g1', { id: 'a2', amount: 100.5, date: TODAY, fromBalance: true });
assert.equal(fin.totalBalance, 899.5, 'aporte marcado desconta do saldo');
assert.equal(fin.entries, before, 'nunca cria despesa (não infla relatórios nem orçamento)');
assert.equal(getGoalSummary(fin.goals[0], TODAY).saved, 300.5);

// valores/metas inválidos devolvem o mesmo objeto
assert.equal(applyGoalContribution(fin, 'g1', { id: 'z', amount: 0 }), fin);
assert.equal(applyGoalContribution(fin, 'g1', { id: 'z', amount: -3 }), fin);
assert.equal(applyGoalContribution(fin, 'nao-existe', { id: 'z', amount: 10 }), fin);

// remover aporte devolve ao saldo só o que tinha saído do saldo
let back = removeGoalContribution(fin, 'g1', 'a1');
assert.equal(back.totalBalance, 899.5);
back = removeGoalContribution(fin, 'g1', 'a2');
assert.equal(back.totalBalance, 1000);
assert.equal(removeGoalContribution(fin, 'g1', 'nao-existe'), fin);

// excluir meta devolve ao saldo o total descontado
const gone = removeGoal(fin, 'g1');
assert.equal(gone.totalBalance, 1000);
assert.equal(gone.goals.length, 0);
assert.equal(removeGoal(fin, 'nao-existe'), fin);

// preserva os outros campos de finances (orçamentos, dívidas...)
const rich = applyGoalContribution({ ...fin, budgets: { rotina: 100 }, debts: [] }, 'g1', { id: 'a3', amount: 10, date: TODAY });
assert.deepEqual(rich.budgets, { rotina: 100 });
assert.deepEqual(rich.debts, []);

// --- visão geral ---
const ov = getGoalsOverview({
  goals: [
    { ...goal, id: 'x1' },
    { ...goal, id: 'x2', contributions: [{ id: 'k', amount: 1200, date: TODAY }] },
    { ...goal, id: 'x3', deadline: '2026-01-01', contributions: [] }
  ]
}, TODAY);
assert.equal(ov.active, 2);
assert.equal(ov.completed, 1);
assert.equal(ov.overdue, 1);
assert.equal(ov.totalSaved, 1500);

console.log('goals.test.mjs OK');
