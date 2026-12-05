import { type Href } from 'expo-router';

import { listRecurring, type Recurring } from '@/api';
import { ListPage } from '@/components/list-page';
import { ListCard } from '@/components/plans/list-card';
import { likely, RecurringRow } from '@/components/plans/recurring-row';
import { TotalsCard } from '@/components/plans/totals-card';
import { formatRupiah, roundMoney } from '@/lib/money';
import { useRouter } from '@/lib/useRouter';
import type { Settle } from '@/lib/useSettling';

// Inactive: not started yet, or ended.
const TABS = [
  { value: 'active', label: 'Active', empty: 'No active recurring.', holds: (r: Recurring) => r.state === 'active' },
  { value: 'inactive', label: 'Inactive', empty: 'No inactive recurring.', holds: (r: Recurring) => r.state !== 'active' },
] as const;

const SETTLE: Settle<Recurring> = { idOf: (r) => r.id, stateOf: (r) => (r.paid ? 'paid' : 'open'), ratioOf: () => 0, hold: 800 };

const load = () => listRecurring();

function totals(items: Recurring[], tab: string) {
  if (tab !== 'active') return null;
  const open = items.filter((r) => !r.paid);
  const sum = (kind: Recurring['kind']) => formatRupiah(roundMoney(open.filter((r) => r.kind === kind).reduce((total, r) => total + likely(r), 0)));
  const overdue = open.filter((r) => r.overdue).length;
  return (
    <TotalsCard
      totals={[
        { label: 'Still to pay', value: sum('expense') },
        { label: 'Still to receive', value: sum('income'), tone: 'good' },
      ]}
      warning={overdue > 0 && `${overdue} overdue`}
    />
  );
}

/** Recurring (stories 30, 52): bills and income that repeat, and whether this cycle's was paid or received. */
export default function RecurringScreen() {
  const router = useRouter();
  return (
    <ListPage
      title="Recurring"
      add={{ label: 'Add Recurring', onPress: () => router.push('/manage/recurring-form' as Href) }}
      load={load}
      tabs={TABS}
      totals={totals}
      settle={SETTLE}
      empty="Nothing repeats yet. Add a bill such as rent, or an income such as a salary."
      problem="Could not load the recurring list"
    >
      {(items, settled) => {
        const card = (rows: Recurring[]) =>
          rows.length ? (
            <ListCard>
              {rows.map((r) => (
                <RecurringRow
                  key={r.id}
                  item={r}
                  settled={settled(r)}
                  onOpen={() => router.push(`/manage/recurring-form?id=${r.id}` as Href)}
                  onPay={() => router.push(`/manage/pay?kind=recurring&id=${r.id}` as Href)}
                />
              ))}
            </ListCard>
          ) : null;
        if (items[0]?.state === 'active') return card(items);
        return (
          <>
            {card(items.filter((r) => r.state === 'upcoming'))}
            {card(items.filter((r) => r.state === 'ended'))}
          </>
        );
      }}
    </ListPage>
  );
}
