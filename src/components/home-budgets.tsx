import { type Href } from 'expo-router';

import { getSetting, listBudgets } from '@/api';
import { BudgetCard, type BudgetRow } from './budget-card';
import { HomeList } from './home-list';

async function load(): Promise<BudgetRow[]> {
  const [budgets, { cycle_start_day: startDay }] = await Promise.all([listBudgets(), getSetting()]);
  return budgets.filter((b) => b.state === 'active' && b.period_type === 'monthly_cycle').map((b) => ({ ...b, startDay }));
}

/** The running monthly budgets, on Home. */
export function HomeBudgets() {
  return (
    <HomeList title="Budgets" more={'/manage/budgets' as Href} load={load} empty="No budgets yet" hint="Your monthly budgets will show up here.">
      {(b) => <BudgetCard key={b.id} item={b} />}
    </HomeList>
  );
}
