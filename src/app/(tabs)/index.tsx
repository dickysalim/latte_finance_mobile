import { useFocusEffect, type Href } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet } from 'react-native';

import { getSetting, listAccounts, listBalanceChanges, listInvites, loadHomeMetric, onAccountsChanged, saveHomeMetric } from '@/api';
import { AppScreen } from '@/components/app-screen';
import { BalanceHero } from '@/components/balance-card';
import { MonthSlider, recentMonths } from '@/components/month-slider';
import { HomeBills } from '@/components/home-bills';
import { HomeBudgets } from '@/components/home-budgets';
import { HomeRecurrings } from '@/components/home-recurrings';
import { RecentTransactions } from '@/components/recent-transactions';
import { PlusIcon } from '@/components/icons';
import { cycleMonth, cycleShift, cycleSpan, fromIso, monthsOn } from '@/lib/calendar';
import { cycleKey, keyMonth, pickCycle, usePickedCycle } from '@/lib/cycleStore';
import { householdToday } from '@/lib/dates';
import { cycleFigures } from '@/lib/netHistory';
import { netTotals } from '@/lib/netTotals';
import { useLoaded } from '@/lib/useLoaded';
import { palette, radius } from '@/theme';
import { useRouter } from '@/lib/useRouter';

/** The slider reaches at least this many months back from the current cycle, further when the picked one is older. */
const MONTH_COUNT = 12;
/** Any cycle can be picked on another page, so the changes reach all the way back. */
const EVERY_CHANGE = '2000-01-01';

/** Months from one first-of-month to another. */
const between = (from: string, to: string) => (Number(to.slice(0, 4)) - Number(from.slice(0, 4))) * 12 + Number(to.slice(5, 7)) - Number(from.slice(5, 7));

/** The household's current cycle and what changed the balances. */
async function loadHistory() {
  const [{ cycle_start_day: startDay }, today] = await Promise.all([getSetting(), householdToday()]);
  const current = cycleMonth(today, startDay);
  const changes = await listBalanceChanges(EVERY_CHANGE);
  return { startDay, current, changes };
}

/** Home (story 57). */
export default function HomeScreen() {
  const { data: history } = useLoaded(loadHistory, onAccountsChanged);
  // Until the cycle is known, the calendar month stands in.
  const current = history?.current;
  const shift = history ? cycleShift(history.startDay) : 0;
  // Shared with the other pages that have a cycle; null is the current one.
  const picked = usePickedCycle();
  const months = useMemo(() => {
    if (!current) return recentMonths(new Date(), MONTH_COUNT, shift);
    const earliest = monthsOn(current, 1 - MONTH_COUNT, 1);
    const first = picked && picked < earliest ? picked : earliest;
    const last = picked && picked > current ? picked : current;
    const day = fromIso(last)!;
    return recentMonths(new Date(day.year, day.month, 1), between(first, last) + 1, shift);
  }, [current, picked, shift]);
  const month = current ? (picked ?? current) : null;
  const selectedKey = month ? cycleKey(month) : months[months.length - 1]!.key;
  const other = !!month && month !== current;
  const router = useRouter();
  const [waiting, setWaiting] = useState(0);
  // Read again on coming back, so an answered invite drops its dot.
  useFocusEffect(
    useCallback(() => {
      let alive = true;
      listInvites()
        .then((invites) => alive && setWaiting(invites.length))
        .catch(() => {});
      return () => {
        alive = false;
      };
    }, []),
  );
  const { data: accounts } = useLoaded(listAccounts, onAccountsChanged);
  const [metric, setMetric] = useState<'net_balance' | 'net_worth'>('net_balance');
  useEffect(() => {
    void loadHomeMetric().then(setMetric);
  }, []);
  const figures = accounts && history ? cycleFigures(netTotals(accounts)[metric], history.changes, metric, month!, history.startDay, history.current) : null;
  // Another picked cycle's days; undefined on the current one.
  const span = history && other ? cycleSpan(month!, history.startDay) : undefined;
  const flip = () => {
    const next = metric === 'net_balance' ? 'net_worth' : 'net_balance';
    setMetric(next);
    void saveHomeMetric(next);
  };

  return (
    <AppScreen
      floating={
        <Pressable accessibilityRole="button" accessibilityLabel="Add Transaction" onPress={() => router.push('/transaction-new' as Href)} style={styles.add}>
          <PlusIcon color={palette.onBrand} size={28} />
        </Pressable>
      }
      hero={(
        <BalanceHero
          title={metric === 'net_balance' ? 'Net Balance' : 'Net Worth'}
          onSwitch={flip}
          cycle={month ?? undefined}
          amount={other ? (figures?.amount ?? null) : accounts ? netTotals(accounts)[metric] : null}
          changeFromLastMonth={figures?.change ?? null}
          waiting={waiting}
          onBell={() => router.push('/manage/invites' as Href)}
        >
          <MonthSlider months={months} selectedKey={selectedKey} onSelect={(key) => current && pickCycle(keyMonth(key), current)} />
        </BalanceHero>
      )}
    >
      {/* What is still to settle belongs to now, so another cycle leaves these out. */}
      {other ? null : (
        <>
          <HomeBills />
          <HomeRecurrings />
        </>
      )}
      <HomeBudgets date={span?.from} />
      <RecentTransactions span={span} />
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  add: {
    width: 60,
    height: 60,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.full,
    backgroundColor: palette.brand,
    boxShadow: '0 6px 14px rgba(55, 31, 26, 0.35)',
  },
});
