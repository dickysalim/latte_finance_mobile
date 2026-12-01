import { type Href } from 'expo-router';

import { listRecurring, type Recurring } from '@/api';
import { ListPage } from '@/components/list-page';
import { RecurringCard } from '@/components/recurring-card';
import { useRouter } from '@/lib/useRouter';

// Inactive: not started yet, or ended.
const TABS = [
  { value: 'active', label: 'Active', empty: 'No active recurring.', holds: (r: Recurring) => r.state === 'active' },
  { value: 'inactive', label: 'Inactive', empty: 'No inactive recurring.', holds: (r: Recurring) => r.state !== 'active' },
] as const;

// Paid ones go last; the rest keep their order. Sorted before the page cuts the list into parts.
const load = () => listRecurring().then((items) => [...items].sort((a, b) => Number(a.paid) - Number(b.paid)));

/** Recurring (stories 30, 52): bills and income that repeat, and whether this cycle's was paid or received. */
export default function RecurringScreen() {
  const router = useRouter();
  return (
    <ListPage
      title="Recurring"
      add={{ label: 'Add Recurring', onPress: () => router.push('/manage/recurring-form' as Href) }}
      load={load}
      pageSize={10}
      tabs={TABS}
      empty="Nothing repeats yet. Add a bill such as rent, or an income such as a salary."
      problem="Could not load the recurring list. Please try again."
    >
      {(items) =>
        items.map((r) => <RecurringCard key={r.id} item={r} />)
      }
    </ListPage>
  );
}
