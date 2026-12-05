import type { Budget } from '@/api';
import { budgetPeriod } from '@/lib/budget';
import { cycleMonth, cycleName, longDate } from '@/lib/calendar';
import { cutRupiah, formatRupiah } from '@/lib/money';
import type { Settle, Settled } from '@/lib/useSettling';
import { palette } from '@/theme';
import { GroupIcon } from '../group-icon';
import { RankedCard } from './ranked-card';

/** A budget with the household's cycle start day, which names its cycles. */
export type BudgetRow = Budget & { startDay: number };

/** Nothing finishes a budget in front of the person; only its bar moves, after it is adjusted. */
export const BUDGET_SETTLE: Settle<BudgetRow> = { idOf: (b) => b.id, stateOf: () => 'open', ratioOf: (b) => b.spent / b.cycle_amount, hold: 0 };

/** Amber from 80% of the amount, red past it. */
export const budgetColor = (ratio: number) => (ratio > 1 ? palette.error : ratio >= 0.8 ? palette.warning : palette.brand);

type Props = {
  item: BudgetRow;
  settled?: Settled;
  /** A cycle already over, being looked back at: nothing is near its limit any more, and what stayed was not spent. */
  past?: boolean;
  onPress?: () => void;
  /** The button of the cycle running now, and its words. */
  adjust?: { title: string; onPress: () => void };
};

/** One budget: what it is on, how much of it is spent, and what is left or over. */
export function BudgetCard({ item: b, settled, past, onPress, adjust }: Props) {
  const ratio = settled?.ratio ?? b.spent / b.cycle_amount;
  const over = b.remaining < 0;
  const ended = b.state === 'ended';
  const upcoming = b.state === 'upcoming';
  const pill = ended ? undefined : upcoming ? { label: 'Not started', tone: 'warn' as const } : over && !past ? { label: 'Over', tone: 'bad' as const } : ratio >= 0.8 && !past ? { label: 'Near limit', tone: 'warn' as const } : b.adjusted ? { label: 'Adjusted', tone: 'grey' as const } : undefined;
  const starts = b.period_type === 'date_range' ? longDate(b.start_date) : cycleName(cycleMonth(b.start_date, b.startDay), b.startDay);
  return (
    <RankedCard
      icon={<GroupIcon icon={b.target_icon} color={b.color} />}
      title={b.target_name}
      caption={budgetPeriod(b, b.startDay)}
      pill={pill}
      paid={`Spent ${cutRupiah(b.spent)}`}
      of={`of ${cutRupiah(b.cycle_amount)}`}
      ratio={ratio}
      barColor={budgetColor(ratio)}
      amount={formatRupiah(Math.abs(b.remaining))}
      amountBad={over && !ended}
      status={upcoming ? `Starts ${starts}` : over ? 'over' : ended || past ? 'left unspent' : b.period_type === 'date_range' ? 'left' : 'left this cycle'}
      statusBad={over && !ended}
      look={ended ? 'faded' : over ? 'late' : undefined}
      stamp={ended ? { label: over ? 'OVER' : 'KEPT', tone: over ? 'bad' : 'good' } : undefined}
      action={adjust ? { title: adjust.title, label: `${adjust.title} ${b.target_name}`, onPress: adjust.onPress } : undefined}
      openLabel={onPress ? `Open budget ${b.target_name}` : undefined}
      onPress={onPress}
    />
  );
}
