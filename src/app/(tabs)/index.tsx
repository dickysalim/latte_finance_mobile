import { StyleSheet, View } from 'react-native';

import { useAuth } from '@/auth/provider';
import { AppScreen } from '@/components/app-screen';
import { BalanceCard } from '@/components/balance-card';
import { ThemedText } from '@/components/themed-text';
import { displayName, householdLabel } from '@/lib/displayName';
import { palette, radius, spacing } from '@/theme';

function greeting(hour: number): string {
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

/** Home (story 57). Accounts and transactions are not built yet, so the balance is 0 and the list is empty. */
export default function HomeScreen() {
  const { me } = useAuth();
  const first = displayName(me?.name).split(' ')[0];
  const household = householdLabel(me?.household_owner_name);

  return (
    <AppScreen>
      <View style={styles.header}>
        <ThemedText variant="title" accessibilityRole="header">
          {first ? `${greeting(new Date().getHours())}, ${first}` : greeting(new Date().getHours())}
        </ThemedText>
        {household ? <ThemedText variant="caption">{household}</ThemedText> : null}
      </View>

      <BalanceCard amount={0} />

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
  header: { gap: 2 },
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
