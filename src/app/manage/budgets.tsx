import { type Href } from 'expo-router';
import { StyleSheet } from 'react-native';

import { getSetting, listBudgets } from '@/api';
import { ListPage } from '@/components/list-page';
import { BUDGET_SETTLE, BudgetCard, type BudgetRow } from '@/components/plans/budget-card';
import { Moving } from '@/components/plans/moving';
import { ThemedText } from '@/components/themed-text';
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
      settle={BUDGET_SETTLE}
      empty="No budgets yet. Set a limit on an expense category or group."
      problem="Could not load the budgets"
    >
      {(budgets, settled) => {
        const card = (b: BudgetRow) => (
          <Moving key={b.id}>
            <BudgetCard
              item={b}
              settled={settled(b)}
              onPress={() => router.push(`/manage/budget-detail?id=${b.id}` as Href)}
              adjust={b.state === 'active' && b.period_type === 'monthly_cycle' ? { title: 'Adjust', onPress: () => router.push(`/manage/budget-adjust?id=${b.id}` as Href) } : undefined}
            />
          </Moving>
        );
        if (budgets[0]?.state === 'active') return budgets.map(card);
        return (['upcoming', 'ended'] as const).map((state) => {
          const part = budgets.filter((b) => b.state === state);
          return part.length
            ? [
                <ThemedText key={state} variant="label" style={styles.heading}>
                  {state === 'upcoming' ? 'Not started' : 'Ended'}
                </ThemedText>,
                ...part.map(card),
              ]
            : null;
        });
      }}
    </ListPage>
  );
}

const styles = StyleSheet.create({ heading: { marginTop: 4, marginHorizontal: 4 } });
