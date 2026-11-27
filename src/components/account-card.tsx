import { Pressable, StyleSheet, View } from 'react-native';

import type { Account } from '@/api';
import { formatRupiah } from '@/lib/money';
import { floatingRow, palette, radius, spacing } from '@/theme';
import { AccountIcon } from './account-icon';
import { ProgressBar } from './progress-bar';
import { ThemedText } from './themed-text';

/** One account in a list: icon, name, balance and the facts that belong to its type. Tapping it opens the editor. */
export function AccountCard({ account, onPress }: { account: Account; onPress: () => void }) {
  const { type, balance } = account;
  const owed = Math.max(0, -balance);
  const limit = account.credit_limit ?? 0;
  const target = account.target_saving ?? 0;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Account ${account.name}`}
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <View style={styles.row}>
        <View style={styles.badge}>
          <AccountIcon name={account.icon} color={palette.brand} size={22} />
        </View>
        <ThemedText variant="bodyStrong" style={styles.name} numberOfLines={1}>
          {account.name}
        </ThemedText>
        <ThemedText variant="bodyStrong">{type === 'credit_card' ? formatRupiah(owed) : formatRupiah(balance)}</ThemedText>
      </View>

      {type === 'credit_card' ? (
        <>
          <ProgressBar ratio={limit > 0 ? owed / limit : 0} />
          <View style={styles.row}>
            <ThemedText variant="caption">{`Limit ${formatRupiah(limit)}`}</ThemedText>
            <ThemedText variant="caption">{account.bill_day ? `Bill day ${account.bill_day}` : 'Bill day unknown'}</ThemedText>
          </View>
        </>
      ) : null}

      {type === 'saving_account' && target > 0 ? (
        <>
          <ProgressBar ratio={balance / target} />
          <ThemedText variant="caption">{`Target ${formatRupiah(target)}`}</ThemedText>
        </>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { ...floatingRow, gap: spacing.sm, padding: spacing.md },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md },
  name: { flex: 1 },
  pressed: { opacity: 0.8 },
  badge: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: radius.full, backgroundColor: palette.appBorder },
});
