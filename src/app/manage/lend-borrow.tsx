import { type Href } from 'expo-router';

import { listLendBorrow, type LendBorrow } from '@/api';
import { GroupIcon } from '@/components/group-icon';
import { ListPage } from '@/components/list-page';
import { PlanCard } from '@/components/plan-card';
import { DIRECTION, lendBorrowStatus } from '@/lib/lendBorrow';
import { formatRupiah } from '@/lib/money';
import { useRouter } from '@/lib/useRouter';

// Inactive: settled or written off.
const TABS = [
  { value: 'active', label: 'Active', empty: 'Nothing open.', holds: (r: LendBorrow) => r.state === 'open' },
  { value: 'inactive', label: 'Inactive', empty: 'Nothing settled or written off.', holds: (r: LendBorrow) => r.state !== 'open' },
] as const;

/** Lend & Borrow: money lent to or borrowed from someone, and how much is still to be paid back. */
export default function LendBorrowScreen() {
  const router = useRouter();
  return (
    <ListPage
      title="Lend & Borrow"
      add={{ label: 'Add Lend or Borrow', onPress: () => router.push('/manage/lend-borrow-form' as Href) }}
      load={listLendBorrow}
      tabs={TABS}
      empty="Nothing yet. Add money you lent or borrowed."
      problem="Could not load this list. Please try again."
    >
      {(records) =>
        records.map((r) => {
          const way = DIRECTION[r.direction];
          return (
            <PlanCard
              key={r.id}
              icon={<GroupIcon icon={way.icon} color={way.color} />}
              flags={[{ label: way.label, tone: way.tone }]}
              title={r.name}
              caption={r.person_name}
              summary={`Paid back ${formatRupiah(r.paid)} / ${formatRupiah(r.amount)}`}
              smallSummary
              ratio={r.paid / r.amount}
              amount={formatRupiah(r.remaining)}
              amountBelow
              narrowAction
              late={r.overdue}
              status={lendBorrowStatus(r)}
              action={
                r.state === 'open'
                  ? { title: way.action, label: `${way.action} ${r.name}`, onPress: () => router.push(`/manage/pay?kind=debt&id=${r.id}` as Href) }
                  : undefined
              }
              editLabel={`Open ${r.name}`}
              onEdit={() => router.push(`/manage/lend-borrow-detail?id=${r.id}` as Href)}
            />
          );
        })
      }
    </ListPage>
  );
}
