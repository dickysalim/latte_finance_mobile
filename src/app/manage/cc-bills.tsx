import { useFocusEffect, useRouter, type Href } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { getSetting, listCardBills } from '@/api';
import { BillCard } from '@/components/bill-card';
import { ListPage } from '@/components/list-page';
import { MonthSlider, recentMonths } from '@/components/month-slider';
import { ThemedText } from '@/components/themed-text';
import { cycleMonth, cycleShift, daysOn, fromIso, longDate, monthsOn } from '@/lib/calendar';
import { householdToday } from '@/lib/dates';
import { billDueDate } from '@/lib/settlement';
import { spacing } from '@/theme';

// The picker reaches at least this far back, and further when a bill does. Ahead, it ends at the current cycle
// unless a bill already entered falls due later.
const MONTHS_BACK = 11;

type Cycles = { startDay: number; today: string; current: string; first: string; last: string };

/** A picker key, as the month slider writes it. */
const keyOf = (month: string) => `${fromIso(month)!.year}-${fromIso(month)!.month + 1}`;

function sliderMonths({ first, last, startDay }: Cycles) {
  const from = fromIso(first)!;
  const to = fromIso(last)!;
  return recentMonths(new Date(to.year, to.month, 1), (to.year - from.year) * 12 + to.month - from.month + 1, cycleShift(startDay));
}

/** The first and last due dates the picked cycle covers. */
function range(selected: string, startDay: number) {
  const [year, month] = selected.split('-');
  const start = monthsOn(`${year}-${month!.padStart(2, '0')}-01`, 0, startDay);
  return `Due ${longDate(start)} to ${longDate(daysOn(monthsOn(start, 1, startDay), -1))}`;
}

/** Credit Card Bills (stories 28, 29): each statement, what is paid and what remains. */
export default function CardBillsScreen() {
  const router = useRouter();
  const [cycles, setCycles] = useState<Cycles | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  // Every visit starts at the current cycle, coming back from a page over this one too.
  useFocusEffect(useCallback(() => setPicked(null), []));

  const load = async () => {
    const [bills, { cycle_start_day: startDay }, today] = await Promise.all([listCardBills(), getSetting(), householdToday()]);
    const current = cycleMonth(today, startDay);
    const used = bills.map((b) => cycleMonth(billDueDate(b), startDay));
    const first = [...used, monthsOn(current, -MONTHS_BACK, 1)].sort()[0]!;
    const last = [...used, current].sort().at(-1)!;
    setCycles({ startDay, today, current, first, last });
    return bills;
  };

  const selected = cycles ? (picked ?? keyOf(cycles.current)) : '';
  return (
    <ListPage
      title="Credit Card Bills"
      add={{ label: 'Add Bill', onPress: () => router.push('/manage/cc-bill-form' as Href) }}
      load={load}
      filter={{
        // The height is held while loading, so the list does not jump.
        control: (
          <View style={styles.picker}>
            {cycles ? (
              <>
                <MonthSlider light months={sliderMonths(cycles)} selectedKey={selected} onSelect={setPicked} />
                <ThemedText variant="caption" style={styles.range}>
                  {range(selected, cycles.startDay)}
                </ThemedText>
              </>
            ) : null}
          </View>
        ),
        holds: (b) => !!cycles && keyOf(cycleMonth(billDueDate(b), cycles.startDay)) === selected,
        empty: 'No bills due in this cycle.',
      }}
      empty="No bills yet. Enter the statement of a credit card each month."
      problem="Could not load the bills. Please try again."
    >
      {(bills) =>
        bills.map((b) => <BillCard key={b.id} item={b} today={cycles?.today ?? ''} />)
      }
    </ListPage>
  );
}

const styles = StyleSheet.create({
  picker: { height: 64, justifyContent: 'center', gap: spacing.xs },
  range: { textAlign: 'center' },
});
