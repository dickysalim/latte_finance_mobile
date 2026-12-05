import { type Href } from 'expo-router';

import { listLendBorrow, type LendBorrow } from '@/api';
import { ListPage } from '@/components/list-page';
import { LEND_SETTLE, LendCard } from '@/components/plans/lend-card';
import { Moving } from '@/components/plans/moving';
import { TotalsCard } from '@/components/plans/totals-card';
import { compactRupiah, roundMoney } from '@/lib/money';
import { useRouter } from '@/lib/useRouter';

// Finished: settled or written off.
const TABS = [
  { value: 'ongoing', label: 'Ongoing', empty: 'Nothing ongoing.', holds: (_: LendBorrow, place: string) => place === 'open' },
  { value: 'finished', label: 'Finished', empty: 'Nothing finished yet.', holds: (_: LendBorrow, place: string) => place !== 'open' },
] as const;

function totals(records: LendBorrow[], tab: string) {
  const sum = (holds: (r: LendBorrow) => boolean, of: (r: LendBorrow) => number) => compactRupiah(roundMoney(records.filter(holds).reduce((total, r) => total + of(r), 0)));
  if (tab === 'finished') {
    return (
      <TotalsCard
        totals={[
          { label: 'Paid back on finished', value: sum(() => true, (r) => r.paid) },
          { label: 'Written off', value: sum((r) => r.state === 'written_off', (r) => r.remaining) },
        ]}
      />
    );
  }
  const overdue = records.filter((r) => r.state === 'open' && r.overdue).length;
  return (
    <TotalsCard
      totals={[
        { label: 'Still to receive', value: sum((r) => r.state === 'open' && r.direction === 'lend', (r) => r.remaining), tone: 'good' },
        { label: 'Still to pay back', value: sum((r) => r.state === 'open' && r.direction === 'borrow', (r) => r.remaining), tone: 'bad' },
      ]}
      warning={overdue > 0 && `${overdue} overdue`}
    />
  );
}

/** Lend & Borrow: money lent to or borrowed from someone, and how much is still to be paid back. */
export default function LendBorrowScreen() {
  const router = useRouter();
  return (
    <ListPage
      title="Lend & Borrow"
      add={{ label: 'Add Lend or Borrow', onPress: () => router.push('/manage/lend-borrow-form' as Href) }}
      load={listLendBorrow}
      tabs={TABS}
      totals={totals}
      settle={LEND_SETTLE}
      empty="Nothing yet. Add money you lent or borrowed."
      problem="Could not load this list"
    >
      {(records, settled) =>
        records.map((r) => (
          <Moving key={r.id} landed={settled(r).stamping}>
            <LendCard item={r} settled={settled(r)} onOpen={() => router.push(`/manage/lend-borrow-form?id=${r.id}` as Href)} onPay={() => router.push(`/manage/pay?kind=debt&id=${r.id}` as Href)} />
          </Moving>
        ))
      }
    </ListPage>
  );
}
