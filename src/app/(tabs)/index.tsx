import { useFocusEffect, useRouter, type Href } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet } from 'react-native';

import { listAccounts, listInvites, loadHomeMetric, onAccountsChanged, saveHomeMetric } from '@/api';
import { AppScreen } from '@/components/app-screen';
import { BalanceHero } from '@/components/balance-card';
import { MonthSlider, recentMonths } from '@/components/month-slider';
import { HomeSection } from '@/components/home-section';
import { RecentTransactions } from '@/components/recent-transactions';
import { PlusIcon } from '@/components/icons';
import { netTotals } from '@/lib/netTotals';
import { useLoaded } from '@/lib/useLoaded';
import { palette, radius } from '@/theme';

// The current month is read from the accounts. Past months and the change are still mock numbers until the
// worker can report month-end balances: each month back is a bit lower.
const MONTH_COUNT = 12;
const mockNetBalance = (monthsAgo: number) => 48_250_000 - monthsAgo * 2_400_000;
const mockChange = (monthsAgo: number) => 3_120_000 - monthsAgo * 400_000;

/** Home (story 57). Need Settlement and Budgets are placeholders until built. */
export default function HomeScreen() {
  const months = useMemo(() => recentMonths(new Date(), MONTH_COUNT), []);
  const [selectedKey, setSelectedKey] = useState(months[months.length - 1].key);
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
  const monthsAgo = months.length - 1 - months.findIndex((m) => m.key === selectedKey);
  const { data: accounts } = useLoaded(listAccounts, onAccountsChanged);
  const [metric, setMetric] = useState<'net_balance' | 'net_worth'>('net_balance');
  useEffect(() => {
    void loadHomeMetric().then(setMetric);
  }, []);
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
          amount={monthsAgo > 0 ? mockNetBalance(monthsAgo) : accounts ? netTotals(accounts)[metric] : null}
          changeFromLastMonth={mockChange(monthsAgo)}
          waiting={waiting}
          onBell={() => router.push('/manage/invites' as Href)}
        >
          <MonthSlider months={months} selectedKey={selectedKey} onSelect={setSelectedKey} />
        </BalanceHero>
      )}
    >
      <HomeSection
        title="Need Settlement"
        emptyTitle="Nothing to settle yet"
        emptyHint="Recurrings, loans and credit card bills due will show up here."
      />
      <HomeSection title="Budgets" emptyTitle="No budgets yet" emptyHint="Your monthly budgets will show up here." />
      <RecentTransactions />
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
