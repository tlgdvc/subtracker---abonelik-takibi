import type { HomeBill, HomeSubscription, PaymentRecord } from '../types.ts';

const toDateInput = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

export const addBillingCycle = (
  dateValue: string,
  cycle: HomeSubscription['billingCycle'],
): string => {
  const source = new Date(`${dateValue}T12:00:00`);
  if (Number.isNaN(source.getTime())) return dateValue;
  if (cycle === 'weekly') source.setDate(source.getDate() + 7);
  if (cycle === 'monthly' || cycle === 'quarterly') {
    const day = source.getDate();
    source.setDate(1);
    source.setMonth(source.getMonth() + (cycle === 'monthly' ? 1 : 3));
    source.setDate(Math.min(day, new Date(source.getFullYear(), source.getMonth() + 1, 0).getDate()));
  }
  if (cycle === 'yearly') {
    const month = source.getMonth();
    const day = source.getDate();
    source.setDate(1);
    source.setFullYear(source.getFullYear() + 1);
    source.setMonth(month);
    source.setDate(Math.min(day, new Date(source.getFullYear(), month + 1, 0).getDate()));
  }
  return toDateInput(source);
};

export const advanceToFuture = (
  dateValue: string,
  cycle: HomeSubscription['billingCycle'],
  today = toDateInput(new Date()),
): string => {
  let next = dateValue;
  let guard = 0;
  while (next < today && guard < 600) {
    const advanced = addBillingCycle(next, cycle);
    if (advanced === next) break;
    next = advanced;
    guard += 1;
  }
  return next;
};

export const settleBill = (
  bill: HomeBill,
  paidAt: string,
  paymentId: string,
): { bill: HomeBill; payment: PaymentRecord } => ({
  bill: {
    ...bill,
    isPaid: !bill.recurring,
    lastPaidAt: paidAt,
    dueDate: bill.recurring
      ? addBillingCycle(bill.dueDate, 'monthly')
      : bill.dueDate,
  },
  payment: {
    id: paymentId,
    householdId: bill.householdId,
    billId: bill.id,
    billName: bill.name,
    amount: bill.amount,
    currency: bill.currency,
    dueDate: bill.dueDate,
    paidAt,
  },
});
