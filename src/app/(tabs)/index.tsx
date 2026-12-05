import { useFocusEffect, type Href } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';

import { accountsChanged, getSetting, listAccounts, listBalanceChanges, listInvites, loadHomeMetric, onAccountsChanged, saveHomeMetric } from '@/api';
import { AppScreen } from '@/components/app-screen';
import { BalanceCard, type ChartMonth } from '@/components/home/balance-card';
import { BudgetGrid } from '@/components/home/budget-grid';
import { DueCards } from '@/components/home/due-cards';
import { TransactionsPanel } from '@/components/home/transactions-panel';
import { Fab } from '@/components/fab';
import { BellIcon, RefreshIcon } from '@/components/icons';
import { ThemedText } from '@/components/themed-text';
import { cycleMonth, cycleShift, cycleSpan, fromIso, MONTHS, monthsOn } from '@/lib/calendar';
import { cycleKey, keyMonth, pickCycle, usePickedCycle } from '@/lib/cycleStore';
import { householdToday } from '@/lib/dates';
import { cycleFigures } from '@/lib/netHistory';
import { netTotals } from '@/lib/netTotals';
import { useLoaded } from '@/lib/useLoaded';
import { useRouter } from '@/lib/useRouter';
import { palette, radius, roundButton, shadows } from '@/theme';

/** The months on the chart at once. */
const SHOWN = 5;
/** The chart reaches at least this many months back from the current cycle, further when the picked one is older. */
const MONTH_COUNT = 12;
/** Any cycle can be picked on another page, so the changes reach all the way back. */
const EVERY_CHANGE = '2000-01-01';
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

/** The household's current cycle and what changed the balances. */
async function loadHistory() {
  const [{ cycle_start_day: startDay }, today] = await Promise.all([getSetting(), householdToday()]);
  const current = cycleMonth(today, startDay);
  const changes = await listBalanceChanges(EVERY_CHANGE);
  return { startDay, today, current, changes };
}

/** Months from one first-of-month to another. */
const between = (from: string, to: string) => (Number(to.slice(0, 4)) - Number(from.slice(0, 4))) * 12 + Number(to.slice(5, 7)) - Number(from.slice(5, 7));

/** The device's month, standing in until the household's cycle is known. */
const deviceMonth = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;
};

/** "Thursday, 3 December" */
function dayTitle(date: string) {
  const d = fromIso(date);
  return d ? `${WEEKDAYS[new Date(d.year, d.month, d.day).getDay()]}, ${d.day} ${MONTHS[d.month]}` : ' ';
}

/** On the web the whole app starts again, which a saved web app has no other button for; phones read the money again. */
const refresh = () => (Platform.OS === 'web' ? window.location.reload() : accountsChanged());

/** Home (story 57). */
export default function HomeScreen() {
  const router = useRouter();
  const { data: history, failed: historyFailed, retry: retryHistory } = useLoaded(loadHistory, onAccountsChanged, '', 'home-history');
  const { data: accounts, failed: accountsFailed, retry: retryAccounts } = useLoaded(listAccounts, onAccountsChanged, '', 'accounts');
  const current = history?.current ?? deviceMonth();
  // Shared with the other pages that have a cycle; null is the current one.
  const picked = usePickedCycle();
  const month = picked ?? current;
  const other = month !== current;
  const startDay = history?.startDay ?? 1;
  const span = history ? cycleSpan(month, startDay) : undefined;

  const [metric, setMetric] = useState<'net_balance' | 'net_worth'>('net_balance');
  useEffect(() => {
    void loadHomeMetric().then(setMetric);
  }, []);
  const flip = () => {
    const next = metric === 'net_balance' ? 'net_worth' : 'net_balance';
    setMetric(next);
    void saveHomeMetric(next);
  };

  // Every month that can be reached, oldest first, and the five of them on the chart.
  const first = [monthsOn(current, 1 - MONTH_COUNT, 1), month].sort()[0]!;
  const last = [current, month].sort()[1]!;
  const reach = Array.from({ length: between(first, last) + 1 }, (_, i) => monthsOn(first, i, 1));
  const at = reach.indexOf(month);
  const [windowAt, setWindow] = useState(reach.length - SHOWN);
  const start = Math.max(0, Math.min(reach.length - SHOWN, Math.max(at - SHOWN + 1, Math.min(windowAt, at))));
  if (start !== windowAt) setWindow(start);

  const now = accounts ? netTotals(accounts)[metric] : null;
  const figures = (of: string) => (accounts && history ? cycleFigures(netTotals(accounts)[metric], history.changes, metric, of, history.startDay, history.current) : null);
  const months: ChartMonth[] = reach.slice(start, start + SHOWN).map((m) => ({ key: cycleKey(m), named: monthsOn(m, cycleShift(startDay), 1).slice(0, 7), change: figures(m)?.change ?? null }));
  const picking = (key: string) => pickCycle(keyMonth(key), current);
  const shown = figures(month);

  const [hidden, setHidden] = useState(false);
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

  return (
    <AppScreen
      floating={
        <Fab label="Add Transaction" onPress={() => router.push('/transaction-new' as Href)} />
      }
    >
      <View style={styles.page}>
        <View style={styles.header}>
          <View>
            <ThemedText variant="rowDetail">{history ? dayTitle(history.today) : ' '}</ThemedText>
            <ThemedText style={styles.heading} accessibilityRole="header">
              Home
            </ThemedText>
          </View>
          <View style={styles.actions}>
            <Pressable accessibilityRole="button" accessibilityLabel="Refresh" onPress={refresh} style={styles.round}>
              <RefreshIcon color={palette.textHeading} size={20} />
            </Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel={waiting ? `Notifications, ${waiting} waiting` : 'Notifications'} onPress={() => router.push('/manage/invites' as Href)} style={styles.round}>
              <BellIcon color={palette.textHeading} size={20} />
              {waiting ? <View style={styles.dot} /> : null}
            </Pressable>
          </View>
        </View>

        <BalanceCard
          title={metric === 'net_balance' ? 'Net Balance' : 'Net Worth'}
          onSwitch={flip}
          months={months}
          selectedKey={cycleKey(month)}
          onSelect={picking}
          previous={at > 0 ? cycleKey(reach[at - 1]!) : undefined}
          next={at < reach.length - 1 ? cycleKey(reach[at + 1]!) : undefined}
          amount={other ? (shown?.amount ?? null) : now}
          change={shown?.change ?? null}
          hidden={hidden}
          onHide={() => setHidden((h) => !h)}
        />
        {historyFailed || accountsFailed ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              retryHistory();
              retryAccounts();
            }}
          >
            <ThemedText variant="error">Could not load your balance. Check the connection and tap to try again.</ThemedText>
          </Pressable>
        ) : null}

        {/* On another cycle these show what was left unpaid in it, so they wait for its dates. */}
        {!other ? <DueCards hidden={hidden} /> : span ? <DueCards span={span} hidden={hidden} /> : null}
        <BudgetGrid date={other ? span?.from : undefined} hidden={hidden} />
        <TransactionsPanel span={span} change={shown?.change ?? null} hidden={hidden} />
      </View>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  // Cards sit closer than sections.
  page: { gap: 10 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 },
  heading: { fontFamily: 'Outfit_600SemiBold', fontSize: 20, lineHeight: 26, color: palette.textHeading },
  actions: { flexDirection: 'row', gap: 8 },
  round: { ...roundButton, borderWidth: 0, boxShadow: shadows.row },
  dot: { position: 'absolute', top: 9, right: 10, width: 8, height: 8, borderRadius: radius.full, backgroundColor: palette.error },
});
