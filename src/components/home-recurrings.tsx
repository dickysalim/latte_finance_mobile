import { type Href } from 'expo-router';

import { getSetting, listRecurring } from '@/api';
import { householdToday } from '@/lib/dates';
import { openRecurring } from '@/lib/settlement';
import { HomeList } from './home-list';
import { RecurringCard } from './recurring-card';

async function load() {
  const [items, { cycle_start_day }, today] = await Promise.all([listRecurring(), getSetting(), householdToday()]);
  return openRecurring(items, today, cycle_start_day);
}

/** The recurrings closest to being overdue, on Home. */
export function HomeRecurrings() {
  return (
    <HomeList title="Recurrings" more={'/manage/recurring' as Href} load={load} hideWhenEmpty empty="Nothing to settle" hint="Recurrings due will show up here.">
      {(r) => <RecurringCard key={r.id} item={r} />}
    </HomeList>
  );
}
