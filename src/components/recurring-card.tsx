import { type Href } from 'expo-router';

import type { Recurring } from '@/api';
import { longDate } from '@/lib/calendar';
import { formatRupiah } from '@/lib/money';
import { GroupIcon } from './group-icon';
import { PlanCard } from './plan-card';
import { useRouter } from '@/lib/useRouter';

/** One recurring, on its own page and on Home. */
export function RecurringCard({ item: r }: { item: Recurring }) {
  const router = useRouter();
  const income = r.kind === 'income';
  return (
    <PlanCard
      icon={<GroupIcon icon={r.category_icon} color={r.color} />}
      title={r.name}
      flags={[
        { label: income ? 'Income' : 'Expense', tone: r.kind },
        ...(r.auto_settle ? [{ label: income ? 'Arrives automatically' : 'Auto debit', tone: 'auto' as const }] : []),
      ]}
      late={r.overdue}
      settled={r.paid}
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
}
