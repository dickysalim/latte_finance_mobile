import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppScreen } from '@/components/app-screen';
import { BalanceHero } from '@/components/balance-card';
import { MonthSlider, recentMonths } from '@/components/month-slider';
import { ThemedText } from '@/components/themed-text';
import { palette, radius, spacing } from '@/theme';

// Mock numbers until accounts and transactions exist (stories 14-17, 22-27): each month back is a bit lower.
const MONTH_COUNT = 12;
const mockNetBalance = (monthsAgo: number) => 48_250_000 - monthsAgo * 2_400_000;
const mockChange = (monthsAgo: number) => 3_120_000 - monthsAgo * 400_000;

/** Home (story 57). The list is empty until transactions are built. */
export default function HomeScreen() {
  const months = useMemo(() => recentMonths(new Date(), MONTH_COUNT), []);
  const [selectedKey, setSelectedKey] = useState(months[months.length - 1].key);
  const monthsAgo = months.length - 1 - months.findIndex((m) => m.key === selectedKey);

  return (
    <AppScreen hero={(
        <BalanceHero netBalance={mockNetBalance(monthsAgo)} changeFromLastMonth={mockChange(monthsAgo)}>
          <MonthSlider months={months} selectedKey={selectedKey} onSelect={setSelectedKey} />
        </BalanceHero>
      )}
    >
      <View style={styles.panel}>
        <ThemedText variant="headline">Recent Transactions</ThemedText>
        <View style={styles.empty}>
          <ThemedText variant="bodyStrong">No transactions yet</ThemedText>
          <ThemedText variant="caption" style={styles.centered}>
            Your latest income and expenses will show up here.
          </ThemedText>
        </View>
      </View>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  panel: {
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radius.lg + 4,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: palette.appBorder,
    backgroundColor: palette.surface,
  },
  empty: { alignItems: 'center', gap: spacing.xs, paddingVertical: spacing.lg },
  centered: { textAlign: 'center' },
});
