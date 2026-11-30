import { type Href } from 'expo-router';
import { useState } from 'react';

import { getSetting, listCardBills } from '@/api';
import { householdToday } from '@/lib/dates';
import { openBills } from '@/lib/settlement';
import { BillCard } from './bill-card';
import { HomeList } from './home-list';

/** The card bills closest to being overdue, on Home. */
export function HomeBills() {
  const [today, setToday] = useState('');
  const load = async () => {
    const [bills, { cycle_start_day }, day] = await Promise.all([listCardBills(), getSetting(), householdToday()]);
    setToday(day);
    return openBills(bills, day, cycle_start_day);
  };
  return (
    <HomeList title="CC Bills" more={'/manage/cc-bills' as Href} load={load} hideWhenEmpty empty="Nothing to settle" hint="Credit card bills due will show up here.">
      {(b) => <BillCard key={b.id} item={b} today={today} />}
    </HomeList>
  );
}
