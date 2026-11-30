import { useFocusEffect, useRouter, type Href } from 'expo-router';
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
import { householdToday } from '@/lib/dates';
import { cycleFigures } from '@/lib/netHistory';
import { netTotals } from '@/lib/netTotals';
import { useLoaded } from '@/lib/useLoaded';
import { palette, radius } from '@/theme';

const MONTH_COUNT = 12;

/** The slider's months end at the household's current cycle, and the changes reach back over all of them. */
async function loadHistory() {
  const [{ cycle_start_day: startDay }, today] = await Promise.all([getSetting(), householdToday()]);
  const current = cycleMonth(today, startDay);
  const changes = await listBalanceChanges(monthsOn(monthsOn(current, 1 - MONTH_COUNT, 1), 0, startDay));
  return { startDay, current, changes };
}

/** Home (story 57). */
export default function HomeScreen() {
  const { data: history } = useLoaded(loadHistory, onAccountsChanged);
  // Until the cycle is known, the calendar month stands in.
  const current = history?.current;
  const shift = history ? cycleShift(history.startDay) : 0;
  const months = useMemo(() => {
    const day = current ? fromIso(current)! : null;
    return recentMonths(day ? new Date(day.year, day.month, 1) : new Date(), MONTH_COUNT, shift);
  }, [current, shift]);
  // null: the current cycle.
  const [picked, setSelectedKey] = useState<string | null>(null);
  const selectedKey = picked && months.some((m) => m.key === picked) ? picked : months[months.length - 1]!.key;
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
  const monthsAgo = months.length - 1 - months.findIndex((m) => m.key === selectedKey);
  const month = history ? monthsOn(history.current, -monthsAgo, 1) : null;
  const figures = accounts && history ? cycleFigures(netTotals(accounts)[metric], history.changes, metric, month!, history.startDay, history.current) : null;
  // The picked past cycle's days; undefined on the current one.
  const span = history && monthsAgo > 0 ? cycleSpan(month!, history.startDay) : undefined;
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
          amount={monthsAgo > 0 ? (figures?.amount ?? null) : accounts ? netTotals(accounts)[metric] : null}
          changeFromLastMonth={figures?.change ?? null}
          waiting={waiting}
          onBell={() => router.push('/manage/invites' as Href)}
        >
          <MonthSlider months={months} selectedKey={selectedKey} onSelect={setSelectedKey} />
        </BalanceHero>
      )}
    >
      {/* What is still to settle belongs to now, so a past cycle leaves these out. */}
      {monthsAgo > 0 ? null : (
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
