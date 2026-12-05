import type { CardBill, Loan, Recurring } from '@/api';
import { cycleMonth, daysOn, longDate, monthsOn } from './calendar';
import { billDueDate, billMinimumSettled, openBills, openRecurring } from './settlement';

/** What Home asks to have paid: card bills, recurrings and loan payments. */

export type Due = {
  id: string;
  name: string;
  icon: string;
  color: string;
  /** 0 means the amount varies. */
  amount: number;
  date: string;
  /** Money coming in, which is received rather than paid. */
  income?: boolean;
};

export type DueKind = 'bill' | 'recurring' | 'loan';

const CARD_MARK = { icon: '💳', color: '#E9DCCB' };

const byDate = (a: Due, b: Due) => a.date.localeCompare(b.date) || a.name.localeCompare(b.name);

const billDue = (b: CardBill): Due => ({ ...CARD_MARK, id: b.id, name: b.account_name, amount: b.remaining, date: billDueDate(b) });
const recurringDue = (r: Recurring): Due => ({ id: r.id, name: r.name, icon: r.category_icon, color: r.color, amount: r.amount, date: r.due_date, income: r.kind === 'income' });
const loanDue = (l: Loan, date: string): Due => ({ id: l.id, name: l.name, icon: l.category_icon, color: l.color, amount: l.monthly_payment_amount, date });

/** Still to settle by the end of the cycle today is in, the closest to (or longest past) due first. */
export function currentDues(bills: CardBill[], recurring: Recurring[], loans: Loan[], today: string, startDay: number): Record<DueKind, Due[]> {
  const end = daysOn(monthsOn(monthsOn(cycleMonth(today, startDay), 0, startDay), 1, startDay), -1);
  return {
    bill: openBills(bills, today, startDay).map(billDue),
    recurring: openRecurring(recurring, today, startDay).map(recurringDue),
    loan: loans
      .filter((l) => l.terms_left > 0 && (!l.paid || l.terms_missed > 0) && l.due_date <= end)
      .map((l) => loanDue(l, l.due_date))
      .sort(byDate),
  };
}

/** What fell due in a past cycle and is still unpaid. `recurring` and `loans` were asked about that cycle. */
export function passedDues(bills: CardBill[], recurring: Recurring[], loans: Loan[], span: { from: string; to: string }): Record<DueKind, Due[]> {
  const within = (date: string) => date >= span.from && date <= span.to;
  return {
    bill: bills.filter((b) => !b.settled && !billMinimumSettled(b) && within(billDueDate(b))).map(billDue).sort(byDate),
    recurring: recurring.filter((r) => r.state === 'active' && !r.paid && r.due_date >= r.start_date).map(recurringDue).sort(byDate),
    loan: loans
      .filter((l) => l.terms_left > 0 && !l.paid && l.cycle_due >= l.start_date && l.cycle_due < l.finish_date)
      .map((l) => loanDue(l, l.cycle_due))
      .sort(byDate),
  };
}

const days = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);

/** "3 Dec" */
export const dayMonth = (date: string) => longDate(date).slice(0, -5);

/** The amber line of a closed card, about its first row. */
export function firstDueLine(first: Due, today: string): string {
  const wait = days(today, first.date);
  return wait < 0 ? 'Oldest one overdue' : wait === 0 ? 'First one today' : wait === 1 ? 'First one tomorrow' : `First one in ${wait} days`;
}

/** What a card adds up: money going out, or what comes in when that is all it holds. */
export function dueTotal(list: Due[]) {
  const out = list.filter((d) => !d.income);
  const counted = out.length ? out : list;
  return { sum: counted.reduce((sum, d) => sum + Math.round(d.amount * 100), 0) / 100, varies: counted.filter((d) => !d.amount).length };
}
