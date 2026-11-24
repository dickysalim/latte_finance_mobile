import { StyleSheet, View } from 'react-native';

import { useAuth } from '@/auth/provider';
import { AppScreen } from '@/components/app-screen';
import { BalanceCard } from '@/components/balance-card';
import { BellIcon } from '@/components/icons';
import { ThemedText } from '@/components/themed-text';
import { householdLabel } from '@/lib/displayName';
import { palette, radius, spacing } from '@/theme';

/** Home (story 57). Accounts and transactions are not built yet, so the balance is 0 and the list is empty. */
export default function HomeScreen() {
  const { me } = useAuth();
  const household = householdLabel(me?.household_owner_name);

  return (
    <AppScreen>
      <View style={styles.header}>
        <ThemedText variant="bodyStrong" style={styles.household}>
          {household}
        </ThemedText>
        <View accessibilityLabel="Notifications" style={styles.bell}>
          <BellIcon color={palette.textHeading} />
        </View>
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
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md },
  household: { flex: 1 },
  bell: {
    width: 46,
    height: 46,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: palette.appBorder,
    backgroundColor: palette.surface,
    boxShadow: '0 4px 12px rgba(74, 43, 27, 0.1)',
  },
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
