import assert from 'node:assert/strict';
import { getCardSummary, getInvoice, installmentValues, invoiceMonthOf } from '../src/utils/cardHelpers.js';

const card = { id: 'c', limit: 1000, closingDay: 3, dueDay: 10, purchases: [{ id: 'p', title: 'TV', amount: 100, installments: 3, date: '2026-12-26' }] };
assert.equal(invoiceMonthOf(card, '2026-12-02'), '2026-12');
assert.equal(invoiceMonthOf(card, '2026-12-03'), '2027-01');
assert.equal(invoiceMonthOf({ closingDay: 28, dueDay: 5 }, '2026-12-10'), '2027-01');
assert.deepEqual(installmentValues(100, 3), [33.34, 33.33, 33.33]);
assert.equal(getInvoice(card, [], '2027-01').total, 33.34);
const paid = [{ cardId: 'c', cardInvoice: '2027-01', amount: 33.34 }];
assert.equal(getInvoice(card, paid, '2027-01').remaining, 0);
assert.equal(getCardSummary(card, paid, '2026-12-26').used, 66.66);
assert.equal(getCardSummary(card, [], '2026-12-26').available, 900);
console.log('credit-card: ok');
