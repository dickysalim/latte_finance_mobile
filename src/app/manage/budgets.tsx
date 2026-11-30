import { useRouter, type Href } from 'expo-router';

import { getSetting, listBudgets, type Budget } from '@/api';
import { GroupIcon } from '@/components/group-icon';
import { ListPage } from '@/components/list-page';
import { PlanCard } from '@/components/plan-card';
import { budgetPeriod } from '@/lib/budget';
import { cycleMonth, longDate, monthName } from '@/lib/calendar';
import { formatRupiah } from '@/lib/money';

type Row = Budget & { startDay: number };

// Inactive: not started yet, or ended.
const TABS = [
  { value: 'active', label: 'Active', empty: 'No active budget.', holds: (b: Row) => b.state === 'active' },
  { value: 'inactive', label: 'Inactive', empty: 'No inactive budget.', holds: (b: Row) => b.state !== 'active' },
] as const;

/** The month naming the cycle that holds a date. */
const cycleName = (date: string, b: Row) => monthName(cycleMonth(date, b.startDay));

async function load(): Promise<Row[]> {
  const [budgets, { cycle_start_day: startDay }] = await Promise.all([listBudgets(), getSetting()]);
  return budgets.map((b) => ({ ...b, startDay }));
}

/** Budget (story 32): what was spent against each limit, per cycle or over a date range. */
export default function BudgetsScreen() {
  const router = useRouter();
  return (
    <ListPage
      title="Budget"
      add={{ title: '+ Add Budget', onPress: () => router.push('/manage/budget-form' as Href) }}
      load={load}
      tabs={TABS}
      empty="No budgets yet. Set a limit on an expense category or group."
      problem="Could not load the budgets. Please try again."
    >
      {(budgets) =>
        budgets.map((b) => {
          const over = b.remaining < 0;
          return (
            <PlanCard
              key={b.id}
              icon={<GroupIcon icon={b.target_icon} color={b.color} />}
              title={b.target_name}
              caption={
                b.state === 'upcoming'
                  ? `Starts ${b.period_type === 'date_range' ? longDate(b.start_date) : cycleName(b.start_date, b)}`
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
              onEdit={() => router.push(`/manage/budget-detail?id=${b.id}` as Href)}
            />
          );
        })
      }
    </ListPage>
  );
}
