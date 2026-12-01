import { type Href } from 'expo-router';

import { getSetting, listBudgets } from '@/api';
import { BudgetCard, type BudgetRow } from './budget-card';
import { HomeList } from './home-list';
import { useRouter } from '@/lib/useRouter';

async function load(date?: string): Promise<BudgetRow[]> {
  const [budgets, { cycle_start_day: startDay }] = await Promise.all([listBudgets(date), getSetting()]);
  return budgets.filter((b) => b.state === 'active' && b.period_type === 'monthly_cycle').map((b) => ({ ...b, startDay }));
}

/** The monthly budgets of the cycle holding `date` (the current one when left out), on Home. */
export function HomeBudgets({ date }: { date?: string }) {
  const router = useRouter();
  // On Home a budget opens what was spent on it that cycle.
  const open = (id: string) => router.push(`/manage/budget-transactions?id=${id}${date ? `&date=${date}` : ''}` as Href);
  return (
    <HomeList
      title="Budgets"
      more={'/manage/budgets' as Href}
      load={() => load(date)}
      reloadKey={date}
      empty={date ? 'No budgets that month' : 'No budgets yet'}
      hint="Your monthly budgets will show up here."
    >
      {(b) => <BudgetCard key={b.id} item={b} onPress={() => open(b.id)} />}
    </HomeList>
  );
}
