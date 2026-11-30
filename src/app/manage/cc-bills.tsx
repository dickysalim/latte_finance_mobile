import { useFocusEffect, useRouter, type Href } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { getSetting, listCardBills, type CardBill } from '@/api';
import { ListPage } from '@/components/list-page';
import { MenuIcon } from '@/components/menu-icon';
import { MonthSlider, recentMonths } from '@/components/month-slider';
import { PlanCard } from '@/components/plan-card';
import { ThemedText } from '@/components/themed-text';
import { cycleMonth, daysOn, fromIso, longDate, monthsOn } from '@/lib/calendar';
import { householdToday } from '@/lib/dates';
import { formatRupiah, formatRupiahShort } from '@/lib/money';
import { palette, radius, spacing } from '@/theme';

// A bill is due this many days after its statement date.
const DAYS_TO_PAY = 14;
// The picker reaches at least this far back, and further when a bill does. Ahead, it ends at the current cycle
// unless a bill already entered falls due later.
const MONTHS_BACK = 11;

const dueDate = (b: CardBill) => daysOn(b.date, DAYS_TO_PAY);

type Cycles = { startDay: number; today: string; current: string; first: string; last: string };

/** A picker key, as the month slider writes it. */
const keyOf = (month: string) => `${fromIso(month)!.year}-${fromIso(month)!.month + 1}`;

function sliderMonths({ first, last }: Cycles) {
  const from = fromIso(first)!;
  const to = fromIso(last)!;
  return recentMonths(new Date(to.year, to.month, 1), (to.year - from.year) * 12 + to.month - from.month + 1);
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
    const used = bills.map((b) => cycleMonth(dueDate(b), startDay));
    const first = [...used, monthsOn(current, -MONTHS_BACK, 1)].sort()[0]!;
    const last = [...used, current].sort().at(-1)!;
    setCycles({ startDay, today, current, first, last });
    return bills;
  };

  const selected = cycles ? (picked ?? keyOf(cycles.current)) : '';
  return (
    <ListPage
      title="Credit Card Bills"
      add={{ title: '+ Add Bill', onPress: () => router.push('/manage/cc-bill-form' as Href) }}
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
        holds: (b) => !!cycles && keyOf(cycleMonth(dueDate(b), cycles.startDay)) === selected,
        empty: 'No bills due in this cycle.',
      }}
      empty="No bills yet. Enter the statement of a credit card each month."
      problem="Could not load the bills. Please try again."
    >
      {(bills) =>
        bills.map((b) => {
          const due = longDate(dueDate(b));
          // Paying the minimum keeps a bill from being late: what is left goes onto the next statement.
          const minimumSettled = !b.settled && b.minimum_payment > 0 && b.paid >= b.minimum_payment;
          const late = !b.settled && !minimumSettled && !!cycles && cycles.today > dueDate(b);
          return (
            <PlanCard
              key={b.id}
              icon={
                <View style={styles.badge}>
                  <MenuIcon name="cc-bills" color={palette.brand} />
                </View>
              }
              title={b.account_name}
              caption={`Statement ${longDate(b.date)}`}
              amount={formatRupiah(b.amount)}
              amountBelow
              narrowAction
              summary={b.minimum_payment > 0 ? `Minimum payment ${formatRupiah(b.minimum_payment)}` : undefined}
              smallSummary
              mark={b.minimum_payment > 0 ? b.minimum_payment / b.amount : undefined}
              progress={{ left: `Paid ${formatRupiahShort(b.paid)} / ${formatRupiahShort(b.amount).replace('Rp ', '')}`, right: '' }}
              late={late}
              ratio={b.paid / b.amount}
              status={b.settled ? 'Settled' : minimumSettled ? `✓ Minimum settled\nDue ${due}` : late ? `⚠ Past due since ${due}` : `Due ${due}`}
              action={
                b.settled
                  ? undefined
                  : { title: 'Pay', label: `Pay ${b.account_name} ${longDate(b.date)}`, onPress: () => router.push(`/manage/pay?kind=bill&id=${b.id}` as Href) }
              }
              editLabel={`Edit bill ${b.account_name} ${longDate(b.date)}`}
              onEdit={() => router.push(`/manage/cc-bill-form?id=${b.id}` as Href)}
            />
          );
        })
      }
    </ListPage>
  );
}

const styles = StyleSheet.create({
  picker: { height: 64, justifyContent: 'center', gap: spacing.xs },
  range: { textAlign: 'center' },
  badge: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: radius.full, backgroundColor: palette.appBorder },
});
