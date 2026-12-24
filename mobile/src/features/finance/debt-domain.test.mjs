import test from 'node:test';
import assert from 'node:assert/strict';

import { isDebtOverdue, summarizeDebts } from './debt-domain.ts';

const today = '2026-12-23';

const debts = [
  { id: 'a', direction: 'payable', counterparty: 'Andi', amount: 50000, dueDate: '2026-12-20', note: null, isSettled: false },
  { id: 'b', direction: 'payable', counterparty: 'Budi', amount: 25000, dueDate: '2026-12-30', note: null, isSettled: false },
  { id: 'c', direction: 'receivable', counterparty: 'Citra', amount: 100000, dueDate: null, note: null, isSettled: false },
  { id: 'd', direction: 'payable', counterparty: 'Doni', amount: 99999, dueDate: '2026-12-01', note: null, isSettled: true },
];

test('sums only unsettled debts per direction', () => {
  const summary = summarizeDebts(debts, today);
  assert.equal(summary.payableTotal, 75000);
  assert.equal(summary.receivableTotal, 100000);
  assert.equal(summary.unsettledCount, 3);
});

test('counts overdue unsettled debts with a passed due date only', () => {
  const summary = summarizeDebts(debts, today);
  assert.equal(summary.overdueCount, 1);
  assert.equal(isDebtOverdue(debts[0], today), true);
  assert.equal(isDebtOverdue(debts[1], today), false);
  assert.equal(isDebtOverdue(debts[2], today), false);
  assert.equal(isDebtOverdue(debts[3], today), false);
});

test('returns zero totals when nothing is unsettled', () => {
  const summary = summarizeDebts([debts[3]], today);
  assert.deepEqual(summary, {
    payableTotal: 0,
    receivableTotal: 0,
    unsettledCount: 0,
    overdueCount: 0,
  });
});
