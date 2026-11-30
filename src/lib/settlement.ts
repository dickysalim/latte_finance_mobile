import type { CardBill, Recurring } from '@/api';
import { cycleMonth, daysOn, monthsOn } from './calendar';

// A bill is due this many days after its statement date.
const DAYS_TO_PAY = 14;

export const billDueDate = (b: CardBill) => daysOn(b.date, DAYS_TO_PAY);

/** Paying the minimum keeps a bill from being late: what is left goes onto the next statement. */
export const billMinimumSettled = (b: CardBill) => !b.settled && b.minimum_payment > 0 && b.paid >= b.minimum_payment;

const cycleEnd = (today: string, startDay: number) => daysOn(monthsOn(monthsOn(cycleMonth(today, startDay), 0, startDay), 1, startDay), -1);

/** Recurrings still to pay or receive by the end of this cycle, the closest to (or longest past) due first. */
export function openRecurring(items: Recurring[], today: string, startDay: number): Recurring[] {
  const end = cycleEnd(today, startDay);
  return items
    .filter((r) => r.state === 'active' && !r.paid && r.due_date <= end)
    .sort((a, b) => a.due_date.localeCompare(b.due_date) || a.name.localeCompare(b.name));
}

/** Card bills still to settle by the end of this cycle, in the same order. */
export function openBills(items: CardBill[], today: string, startDay: number): CardBill[] {
  const end = cycleEnd(today, startDay);
  return items
    .filter((b) => !b.settled && !billMinimumSettled(b) && billDueDate(b) <= end)
    .sort((a, b) => billDueDate(a).localeCompare(billDueDate(b)) || a.account_name.localeCompare(b.account_name));
}
