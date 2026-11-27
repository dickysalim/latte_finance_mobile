import { useRouter, type Href } from 'expo-router';

import { listBudgets } from '@/api';
import { GroupIcon } from '@/components/group-icon';
import { ListPage } from '@/components/list-page';
import { PlanCard } from '@/components/plan-card';
import { longDate } from '@/lib/calendar';
import { formatRupiah } from '@/lib/money';

/** Budget (story 32): what was spent against each limit, per cycle or over a date range. */
export default function BudgetsScreen() {
  const router = useRouter();
  return (
    <ListPage
      title="Budget"
      add={{ title: '+ Add Budget', onPress: () => router.push('/manage/budget-form' as Href) }}
      load={listBudgets}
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
              caption={b.period_type === 'monthly_cycle' ? 'Every month' : `${longDate(b.start_date)} to ${longDate(b.end_date!)}`}
              amount={formatRupiah(b.amount)}
              ratio={b.spent / b.amount}
              over={over}
              status={`Spent ${formatRupiah(b.spent)} · ${over ? `over by ${formatRupiah(-b.remaining)}` : `${formatRupiah(b.remaining)} left`}`}
              editLabel={`Edit budget ${b.target_name}`}
              onEdit={() => router.push(`/manage/budget-form?id=${b.id}` as Href)}
            />
          );
        })
      }
    </ListPage>
  );
}
