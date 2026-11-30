import type { BalanceChange } from '@/api';
import { monthsOn } from './calendar';

export type Metric = 'net_balance' | 'net_worth';

/**
 * A metric at the end of the cycle starting in `month` (its first day), and what that cycle changed. Worked backwards
 * from what it is now: every later change is taken off. The current cycle's amount is `now` itself.
 */
export function cycleFigures(now: number, changes: BalanceChange[], metric: Metric, month: string, startDay: number, current: string) {
  const start = monthsOn(month, 0, startDay);
  const next = monthsOn(monthsOn(month, 1, 1), 0, startDay);
  const counted = changes.filter((c) => metric === 'net_worth' || !c.saving);
  // Summed in cents, so float leftovers do not build up.
  const sum = (list: BalanceChange[]) => list.reduce((total, c) => total + Math.round(c.change * 100), 0);
  const isCurrent = month === current;
  const later = isCurrent ? 0 : sum(counted.filter((c) => c.date >= next));
  return {
    amount: (Math.round(now * 100) - later) / 100,
    // The current cycle takes in what is already dated beyond it, as the balance does.
    change: sum(counted.filter((c) => c.date >= start && (isCurrent || c.date < next))) / 100,
  };
}
