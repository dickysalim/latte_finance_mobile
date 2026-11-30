import type { Budget } from '@/api';
import { cycleMonth, cycleName, daysOn, longDate, monthsOn } from './calendar';

/** How a budget repeats, naming each cycle after the month it ends in. */
export function budgetPeriod(b: Budget, startDay: number): string {
  if (b.period_type === 'date_range') return `${longDate(b.start_date)} to ${longDate(b.end_date!)}`;
  const name = (date: string) => cycleName(cycleMonth(date, startDay), startDay);
  return `Every month · ${b.end_date ? `${name(b.start_date)} to ${name(b.end_date)}` : `from ${name(b.start_date)}`}`;
}

/**
 * What ending a running budget would do, or null when it already ends as early as it can: a monthly budget stops
 * after this cycle, a date range today.
 */
export function budgetEnding(b: Budget, today: string, startDay: number): { end_date: string; message: string } | null {
  const undo = 'What was spent stays in the history. Changing the end here can undo this.';
  if (b.period_type === 'date_range') {
    return b.end_date! > today ? { end_date: today, message: `Today becomes its last day. ${undo}` } : null;
  }
  const month = cycleMonth(today, startDay);
  if (b.end_date && cycleMonth(b.end_date, startDay) <= month) return null;
  const last = daysOn(monthsOn(monthsOn(month, 0, startDay), 1, startDay), -1);
  return { end_date: last, message: `${cycleName(month, startDay)} becomes its last cycle, ending ${longDate(last)}. ${undo}` };
}
