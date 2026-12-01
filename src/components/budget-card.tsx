import { type Href } from 'expo-router';

import type { Budget } from '@/api';
import { budgetPeriod } from '@/lib/budget';
import { cycleMonth, cycleName, longDate } from '@/lib/calendar';
import { formatRupiah } from '@/lib/money';
import { GroupIcon } from './group-icon';
import { PlanCard } from './plan-card';
import { useRouter } from '@/lib/useRouter';

/** A budget with the household's cycle start day, which names its cycles. */
export type BudgetRow = Budget & { startDay: number };

/** The month naming the cycle that holds a date. */
const nameOf = (date: string, b: BudgetRow) => cycleName(cycleMonth(date, b.startDay), b.startDay);

/** One budget, on its own page and on Home. */
export function BudgetCard({ item: b, onPress }: { item: BudgetRow; /** Instead of opening the budget. */ onPress?: () => void }) {
  const router = useRouter();
  const over = b.remaining < 0;
  return (
    <PlanCard
      icon={<GroupIcon icon={b.target_icon} color={b.color} />}
      title={b.target_name}
      caption={
        b.state === 'upcoming'
          ? `Starts ${b.period_type === 'date_range' ? longDate(b.start_date) : nameOf(b.start_date, b)}`
          : over
            ? `Over by ${formatRupiah(-b.remaining)}`
            : `${formatRupiah(b.remaining)} left`
      }
      regularCaption
      compact
      ratio={b.spent / b.cycle_amount}
      over={over}
      progress={{ left: `Spent ${formatRupiah(b.spent)} / ${formatRupiah(b.cycle_amount)}`, right: b.adjusted ? 'Adjusted' : '' }}
      status={budgetPeriod(b, b.startDay)}
      editLabel={`Open budget ${b.target_name}`}
      onEdit={onPress ?? (() => router.push(`/manage/budget-detail?id=${b.id}` as Href))}
    />
  );
}
