import { Pressable, StyleSheet, View } from 'react-native';

import type { Transaction } from '@/api';
import { longDate } from '@/lib/calendar';
import { formatRupiah } from '@/lib/money';
import { useOpenTransaction } from '@/lib/openTransaction';
import { floatingRow, palette, radius, spacing } from '@/theme';
import { GroupIcon } from './group-icon';
import { SwapIcon } from './icons';
import { ThemedText } from './themed-text';

const MONEY_IN = new Set<Transaction['type']>(['income', 'adjust_up', 'debt_in']);

/** One transaction. Tapping it opens it. */
export function TransactionRow({ item }: { item: Transaction }) {
  const open = useOpenTransaction();
  const transfer = item.type === 'transfer_out' || item.type === 'transfer_in';
  const incoming = MONEY_IN.has(item.type);
  // A transfer, an adjustment or a lend and borrow movement has no category: its kind stands in.
  const headline = transfer ? 'Transfer' : (item.category_name ?? (item.type.startsWith('debt') ? 'Lend & Borrow' : 'Adjustment'));
  const account = transfer ? `${item.account_name} to ${item.other_account_name}` : item.account_name;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`Open ${item.name}`} onPress={() => open(item)} style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
      {item.category_icon && item.group_color ? (
        <GroupIcon icon={item.category_icon} color={item.group_color} />
      ) : (
        <View style={styles.plain}>
          <SwapIcon color={palette.brand} />
        </View>
      )}
      <View style={styles.text}>
        <ThemedText variant="rowDetail">
          {longDate(item.date)}
        </ThemedText>
        <ThemedText variant="rowTitle">
          {item.name}
        </ThemedText>
        <ThemedText variant="rowDetail" numberOfLines={2}>
          {`${headline} · ${account}`}
        </ThemedText>
      </View>
      <ThemedText variant="rowTitle" numberOfLines={1} style={[styles.value, transfer ? styles.moved : incoming ? styles.incoming : styles.outgoing]}>
        {transfer ? '' : incoming ? '+' : '-'}
        {formatRupiah(item.amount)}
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pressed: { opacity: 0.8 },
  row: { ...floatingRow, flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.md },
  value: { marginLeft: 'auto', flexShrink: 0 },
  plain: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: radius.full, backgroundColor: palette.brandTint },
  // Narrower than the row, so the text keeps to the left and wraps there; the value stays at the right.
  // A long amount takes room from the text rather than breaking in two.
  text: { width: '55%', flexShrink: 1 },
  incoming: { color: palette.success },
  outgoing: { color: palette.error },
  moved: { color: palette.transfer },
});
