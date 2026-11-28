import { useRouter, type Href } from 'expo-router';

import { listRecurring, type Recurring } from '@/api';
import { GroupIcon } from '@/components/group-icon';
import { ListPage } from '@/components/list-page';
import { PlanCard } from '@/components/plan-card';
import { longDate } from '@/lib/calendar';
import { formatRupiah } from '@/lib/money';

// Inactive: not started yet, or ended.
const TABS = [
  { value: 'active', label: 'Active', empty: 'No active recurring.', holds: (r: Recurring) => r.state === 'active' },
  { value: 'inactive', label: 'Inactive', empty: 'No inactive recurring.', holds: (r: Recurring) => r.state !== 'active' },
] as const;

/** Recurring (stories 30, 52): bills and income that repeat, and whether this cycle's was paid or received. */
export default function RecurringScreen() {
  const router = useRouter();
  return (
    <ListPage
      title="Recurring"
      add={{ title: '+ Add Recurring', onPress: () => router.push('/manage/recurring-form' as Href) }}
      load={listRecurring}
      pageSize={10}
      tabs={TABS}
      empty="Nothing repeats yet. Add a bill such as rent, or an income such as a salary."
      problem="Could not load the recurring list. Please try again."
    >
      {(items) =>
        items.map((r) => {
          const income = r.kind === 'income';
          return (
            <PlanCard
              key={r.id}
              icon={<GroupIcon icon={r.category_icon} color={r.color} />}
              title={r.name}
              flags={[
                { label: income ? 'Income' : 'Expense', tone: r.kind },
                ...(r.auto_settle ? [{ label: income ? 'Arrives automatically' : 'Auto debit', tone: 'auto' as const }] : []),
              ]}
              late={r.overdue}
              caption={r.account_name}
              amount={r.amount ? formatRupiah(r.amount) : 'Varies'}
              amountBelow
              status={
                r.state === 'upcoming'
                  ? `Starts ${longDate(r.start_date)}`
                  : r.state === 'ended'
                    ? `Ended ${longDate(r.end_date!)}`
                    : r.paid
                      ? income
                        ? 'Received this cycle'
                        : 'Paid this cycle'
                      : r.overdue
                        ? `⚠ Overdue since ${longDate(r.due_date)}`
                        : `Due ${longDate(r.due_date)}`
              }
              action={
                r.paid || r.state !== 'active'
                  ? undefined
                  : {
                      title: income ? 'Receive' : 'Pay',
                      label: `${income ? 'Receive' : 'Pay'} ${r.name}`,
                      onPress: () => router.push(`/manage/pay?kind=recurring&id=${r.id}` as Href),
                    }
              }
              editLabel={`Edit recurring ${r.name}`}
              onEdit={() => router.push(`/manage/recurring-form?id=${r.id}` as Href)}
            />
          );
        })
      }
    </ListPage>
  );
}
