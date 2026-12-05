import { type Href } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { getSetting, listCardBills, type CardBill } from '@/api';
import { ListPage } from '@/components/list-page';
import { Enter } from '@/components/motion';
import { MonthSlider, recentMonths } from '@/components/month-slider';
import { BILL_SETTLE, BillCard, pastDue } from '@/components/plans/bill-card';
import { Moving } from '@/components/plans/moving';
import { TotalsCard } from '@/components/plans/totals-card';
import { ThemedText } from '@/components/themed-text';
import { cycleMonth, cycleShift, daysOn, fromIso, longDate, monthsOn } from '@/lib/calendar';
import { cycleKey, keyMonth, pickCycle, usePickedCycle } from '@/lib/cycleStore';
import { householdToday } from '@/lib/dates';
import { formatRupiah, roundMoney } from '@/lib/money';
import { billDueDate } from '@/lib/settlement';
import { spacing } from '@/theme';
import { useRouter } from '@/lib/useRouter';

// The picker reaches at least this far back, and further when a bill does. Ahead, it ends at the current cycle
// unless a bill already entered falls due later.
const MONTHS_BACK = 11;

type Cycles = { startDay: number; today: string; current: string; first: string; last: string };

/** The slider's months, reaching the picked one even when no bill does. */
function sliderMonths({ first, last, startDay }: Cycles, picked: string | null) {
  const from = fromIso(picked && picked < first ? picked : first)!;
  const to = fromIso(picked && picked > last ? picked : last)!;
  return recentMonths(new Date(to.year, to.month, 1), (to.year - from.year) * 12 + to.month - from.month + 1, cycleShift(startDay));
}

/** The first and last due dates the picked cycle covers. */
function range(month: string, startDay: number) {
  const start = monthsOn(month, 0, startDay);
  return `Due ${longDate(start)} to ${longDate(daysOn(monthsOn(start, 1, startDay), -1))}`;
}

/** The range of due dates comes in from the side the picked month lies on. */
function Range({ month, startDay }: { month: string; startDay: number }) {
  const [seen, setSeen] = useState({ month, side: 1 });
  if (seen.month !== month) setSeen({ month, side: month > seen.month ? 1 : -1 });
  return (
    <Enter on={month} from={{ x: 24 * seen.side }} ms={380} curve="cycle">
      <ThemedText variant="caption" style={styles.range}>
        {range(month, startDay)}
      </ThemedText>
    </Enter>
  );
}

function totals(bills: CardBill[], today: string) {
  const open = bills.filter((b) => !b.settled);
  const sum = (of: (b: CardBill) => number) => formatRupiah(roundMoney(open.reduce((total, b) => total + of(b), 0)));
  const late = open.filter((b) => pastDue(b, today)).length;
  return (
    <TotalsCard
      totals={[
        { label: 'Still to pay', value: sum((b) => b.remaining) },
        { label: 'Minimum still due', value: sum((b) => Math.max(0, b.minimum_payment - b.paid)) },
      ]}
      warning={late > 0 && `${late} past due`}
    />
  );
}

/** Credit Card Bills (stories 28, 29): each statement, what is paid and what remains. */
export default function CardBillsScreen() {
  const router = useRouter();
  const [cycles, setCycles] = useState<Cycles | null>(null);
  const picked = usePickedCycle();

  const load = async () => {
    const [bills, { cycle_start_day: startDay }, today] = await Promise.all([listCardBills(), getSetting(), householdToday()]);
    const current = cycleMonth(today, startDay);
    const used = bills.map((b) => cycleMonth(billDueDate(b), startDay));
    const first = [...used, monthsOn(current, -MONTHS_BACK, 1)].sort()[0]!;
    const last = [...used, current].sort().at(-1)!;
    setCycles({ startDay, today, current, first, last });
    // By due date; the settled ones move below them.
    return [...bills].sort((a, b) => billDueDate(a).localeCompare(billDueDate(b)) || a.account_name.localeCompare(b.account_name));
  };

  const month = cycles ? (picked ?? cycles.current) : '';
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
                <MonthSlider light months={sliderMonths(cycles, picked)} selectedKey={cycleKey(month)} onSelect={(key) => pickCycle(keyMonth(key), cycles.current)} />
                <Range month={month} startDay={cycles.startDay} />
              </>
            ) : null}
          </View>
        ),
        holds: (b) => !!cycles && cycleMonth(billDueDate(b), cycles.startDay) === month,
        empty: 'No bills due in this cycle.',
        at: month,
      }}
      totals={(bills) => totals(bills, cycles?.today ?? '')}
      settle={BILL_SETTLE}
      empty="No bills yet. Enter the statement of a credit card each month."
      problem="Could not load the bills"
    >
      {(bills, settled) =>
        bills.map((b) => (
          <Moving key={b.id} landed={settled(b).stamping}>
            <BillCard
              item={b}
              today={cycles?.today ?? ''}
              settled={settled(b)}
              onOpen={() => router.push(`/manage/cc-bill-form?id=${b.id}` as Href)}
              onPay={() => router.push(`/manage/pay?kind=bill&id=${b.id}` as Href)}
            />
          </Moving>
        ))
      }
    </ListPage>
  );
}

const styles = StyleSheet.create({
  picker: { height: 64, justifyContent: 'center', gap: spacing.xs },
  range: { textAlign: 'center' },
});
