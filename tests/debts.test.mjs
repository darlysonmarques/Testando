import assert from 'node:assert/strict';
import { getDebtSummary, getDebtsOverview, normalizeDebts, parseMoneyText } from '../src/utils/debtHelpers.js';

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
console.log('debts.test.mjs OK');
