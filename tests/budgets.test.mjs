import assert from 'node:assert/strict';
import { diffBudgetAlerts, getBudgetLevel, getBudgetRows, normalizeBudgets } from '../src/utils/budgetHelpers.js';

const MONTH = '2026-12';
const fin = {
  customCategories: [{ id: 'custom_alim', label: 'Alimentação', colorId: 'cyan' }],
  budgets: { custom_alim: 500, rotina: 100, essencial: 'abc', objetivo: -5 },
  entries: [
    { kind: 'expense', amount: 320, expenseType: 'custom_alim', monthKey: MONTH },
    { kind: 'expense', amount: 85, expenseType: 'rotina', monthKey: MONTH },
    { kind: 'expense', amount: 999, expenseType: 'rotina', monthKey: '2026-11' },
    { kind: 'income', amount: 5000, expenseType: 'entrada', monthKey: MONTH }
  ]
};

// limites inválidos são ignorados
assert.deepEqual(normalizeBudgets(fin), { custom_alim: 500, rotina: 100 });
assert.deepEqual(normalizeBudgets({ budgets: [1, 2] }), {});
assert.deepEqual(normalizeBudgets(undefined), {});

// níveis: 80% avisa, 100% estoura
assert.equal(getBudgetLevel(79, 100), 'ok');
assert.equal(getBudgetLevel(80, 100), 'warn');
assert.equal(getBudgetLevel(100, 100), 'over');
assert.equal(getBudgetLevel(50, 0), 'ok');

// linhas: só o mês pedido, só despesas, só categorias com limite
let rows = getBudgetRows(fin.entries, MONTH, fin);
assert.deepEqual(rows.map((r) => [r.label, r.spent, r.limit, r.pct, r.level, r.remaining]), [
  ['Lazer', 85, 100, 85, 'warn', 15],
  ['Alimentação', 320, 500, 64, 'ok', 180]
]);

// avisa uma vez por nível; repetir sem mudança não avisa de novo
let d = diffBudgetAlerts(rows, MONTH, {});
assert.deepEqual(d.alerts.map((a) => [a.row.label, a.level]), [['Lazer', 'warn']]);
assert.equal(diffBudgetAlerts(rows, MONTH, d.nextMarkers), null);

// estourou: novo aviso
const over = [...fin.entries, { kind: 'expense', amount: 30, expenseType: 'rotina', monthKey: MONTH }];
rows = getBudgetRows(over, MONTH, fin);
const d2 = diffBudgetAlerts(rows, MONTH, d.nextMarkers);
assert.deepEqual(d2.alerts.map((a) => a.level), ['over']);

// limite aumentado: desce em silêncio e pode avisar de novo depois
rows = getBudgetRows(over, MONTH, { ...fin, budgets: { ...fin.budgets, rotina: 1000 } });
const d3 = diffBudgetAlerts(rows, MONTH, d2.nextMarkers);
assert.equal(d3.alerts.length, 0);
assert.equal(d3.nextMarkers['2026-12:rotina'], undefined);

// mês novo limpa marcadores antigos
const d4 = diffBudgetAlerts(rows, '2027-01', { '2026-12:rotina': 'over' });
assert.deepEqual(d4, { alerts: [], nextMarkers: {} });

console.log('budgets.test.mjs OK');
