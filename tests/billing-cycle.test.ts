import assert from 'node:assert/strict';
import test from 'node:test';
import { addBillingCycle, advanceToFuture, settleBill } from '../src/lib/billing.ts';
import type { HomeBill } from '../src/types.ts';

test('monthly cycles preserve the last valid day', () => {
  assert.equal(addBillingCycle('2026-01-31', 'monthly'), '2026-02-28');
  assert.equal(addBillingCycle('2028-01-31', 'monthly'), '2028-02-29');
});

test('paying a recurring bill records history and opens the next due date', () => {
  const bill: HomeBill = {
    id: 'bill-1', householdId: 'home-1', name: 'Internet', category: 'İnternet',
    amount: 650, currency: 'TRY', dueDate: '2026-01-31', recurring: true, isPaid: false,
  };
  const result = settleBill(bill, '2026-01-30T10:00:00.000Z', 'payment-1');
  assert.equal(result.bill.dueDate, '2026-02-28');
  assert.equal(result.bill.isPaid, false);
  assert.equal(result.payment.dueDate, '2026-01-31');
  assert.equal(result.payment.amount, 650);
});

test('weekly, quarterly and yearly cycles advance correctly', () => {
  assert.equal(addBillingCycle('2026-07-23', 'weekly'), '2026-07-30');
  assert.equal(addBillingCycle('2026-01-31', 'quarterly'), '2026-04-30');
  assert.equal(addBillingCycle('2028-02-29', 'yearly'), '2029-02-28');
});

test('past subscription dates advance to the first current or future period', () => {
  assert.equal(advanceToFuture('2026-01-15', 'monthly', '2026-07-23'), '2026-08-15');
  assert.equal(advanceToFuture('2026-07-23', 'monthly', '2026-07-23'), '2026-07-23');
});
