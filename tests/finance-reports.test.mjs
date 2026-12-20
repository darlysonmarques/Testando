import assert from 'node:assert/strict';
import { buildMonthComparison, getExpenseByCategory, getMonthTotals, getMonthlySeries, shiftMonthKey } from '../src/utils/financeReports.js';

const entries = [
  { kind: 'expense', amount: 300, expenseType: 'essencial', monthKey: '2026-12' },
  { kind: 'expense', amount: 100, expenseType: 'rotina', monthKey: '2026-12' },
  { kind: 'expense', amount: 50, expenseType: 'assinaturas', monthKey: '2026-12' },
  { kind: 'expense', amount: 7, expenseType: 'categoria-apagada', monthKey: '2026-12' },
  { kind: 'expense', amount: 220, expenseType: 'essencial', monthKey: '2026-11' },
  { kind: 'income', amount: 3000, monthKey: '2026-12' },
  { kind: 'income', amount: 2900, date: '2026-11-05' }
];

// virada de ano
assert.equal(shiftMonthKey('2026-01', -1), '2025-12');
assert.equal(shiftMonthKey('2026-12', 1), '2027-01');

assert.deepEqual(getMonthTotals(entries, '2026-12'), { income: 3000, expense: 457 });
assert.deepEqual(getMonthTotals(entries, '2026-11'), { income: 2900, expense: 220 });

// categorias ordenadas; assinaturas e categoria apagada não somem do total
const cats = getExpenseByCategory(entries, '2026-12', {});
assert.deepEqual(cats.map((c) => [c.label, c.sum]), [['Essencial', 300], ['Lazer', 100], ['Assinaturas', 50], ['Outros', 7]]);
assert.equal(cats.reduce((a, c) => a + c.sum, 0), 457);

// comparativo com o mês anterior
const cmp = buildMonthComparison(entries, '2026-12', {});
assert.equal(cmp.prevKey, '2026-11');
assert.equal(cmp.hasPrevious, true);
assert.equal(cmp.expense.diff, 237);
assert.equal(cmp.income.diff, 100);
assert.equal(cmp.categories.find((c) => c.id === 'essencial').diff, 80);

// sem mês anterior
assert.equal(buildMonthComparison(entries, '2026-10', {}).hasPrevious, false);

// série dos últimos meses, em ordem cronológica
assert.deepEqual(getMonthlySeries(entries, '2026-12', 3).map((s) => [s.key, s.expense]), [['2026-10', 0], ['2026-11', 220], ['2026-12', 457]]);

console.log('finance-reports.test.mjs OK');
