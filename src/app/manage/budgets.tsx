import { type Href } from 'expo-router';

import { getSetting, listBudgets } from '@/api';
import { BudgetCard, type BudgetRow } from '@/components/budget-card';
import { ListPage } from '@/components/list-page';
import { useRouter } from '@/lib/useRouter';

// Inactive: not started yet, or ended.
const TABS = [
  { value: 'active', label: 'Active', empty: 'No active budget.', holds: (b: BudgetRow) => b.state === 'active' },
  { value: 'inactive', label: 'Inactive', empty: 'No inactive budget.', holds: (b: BudgetRow) => b.state !== 'active' },
] as const;

async function load(): Promise<BudgetRow[]> {
  const [budgets, { cycle_start_day: startDay }] = await Promise.all([listBudgets(), getSetting()]);
  return budgets.map((b) => ({ ...b, startDay }));
}

/** Budget (story 32): what was spent against each limit, per cycle or over a date range. */
export default function BudgetsScreen() {
  const router = useRouter();
  return (
    <ListPage
      title="Budget"
      add={{ label: 'Add Budget', onPress: () => router.push('/manage/budget-form' as Href) }}
      load={load}
      tabs={TABS}
      empty="No budgets yet. Set a limit on an expense category or group."
      problem="Could not load the budgets. Please try again."
    >
      {(budgets) =>
        budgets.map((b) => <BudgetCard key={b.id} item={b} />)
      }
    </ListPage>
  );
}
