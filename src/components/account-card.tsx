import { Pressable, StyleSheet, View } from 'react-native';

import type { Account } from '@/api';
import { formatRupiah } from '@/lib/money';
import { palette, radius, spacing } from '@/theme';
import { AccountIcon } from './account-icon';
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
          <Progress ratio={limit > 0 ? owed / limit : 0} />
          <View style={styles.row}>
            <ThemedText variant="caption">{`Limit ${formatRupiah(limit)}`}</ThemedText>
            <ThemedText variant="caption">{account.bill_day ? `Bill day ${account.bill_day}` : 'Bill day unknown'}</ThemedText>
          </View>
        </>
      ) : null}

      {type === 'saving_account' && target > 0 ? (
        <>
          <Progress ratio={balance / target} />
          <ThemedText variant="caption">{`Target ${formatRupiah(target)}`}</ThemedText>
        </>
      ) : null}
    </Pressable>
  );
}

function Progress({ ratio }: { ratio: number }) {
  const pct = Math.round(Math.min(1, Math.max(0, ratio)) * 100);
  return (
    <View style={styles.track}>
      <View style={[styles.fill, { width: `${pct}%` }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: palette.appBorder,
    backgroundColor: palette.surface,
  },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md },
  name: { flex: 1 },
  pressed: { opacity: 0.8 },
  badge: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: radius.full, backgroundColor: palette.appBorder },
  track: { height: 6, borderRadius: radius.full, overflow: 'hidden', backgroundColor: palette.appBorder },
  fill: { height: '100%', borderRadius: radius.full, backgroundColor: palette.brand },
});
