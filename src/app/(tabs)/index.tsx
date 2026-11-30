import { useFocusEffect, useRouter, type Href } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';

import { listInvites } from '@/api';

import { AppScreen } from '@/components/app-screen';
import { BalanceHero } from '@/components/balance-card';
import { MonthSlider, recentMonths } from '@/components/month-slider';
import { HomeSection } from '@/components/home-section';

// Mock numbers until accounts and transactions exist (stories 14-17, 22-27): each month back is a bit lower.
const MONTH_COUNT = 12;
const mockNetBalance = (monthsAgo: number) => 48_250_000 - monthsAgo * 2_400_000;
const mockChange = (monthsAgo: number) => 3_120_000 - monthsAgo * 400_000;

/** Home (story 57). Need Settlement, Budgets and Transactions are placeholders until built. */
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

  return (
    <AppScreen hero={(
        <BalanceHero
          netBalance={mockNetBalance(monthsAgo)}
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
      <HomeSection
        title="Recent Transactions"
        emptyTitle="No transactions yet"
        emptyHint="Your latest income and expenses will show up here."
      />
    </AppScreen>
  );
}
