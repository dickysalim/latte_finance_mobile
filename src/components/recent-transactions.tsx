import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { listTransactions, onAccountsChanged, type Transaction } from '@/api';
import { longDate } from '@/lib/calendar';
import { formatRupiah } from '@/lib/money';
import { useOpenTransaction } from '@/lib/openTransaction';
import { useLoaded } from '@/lib/useLoaded';
import { floatingRow, palette, radius, spacing } from '@/theme';
import { Button } from './button';
import { GroupIcon } from './group-icon';
import { HomeSection } from './home-section';
import { SwapIcon } from './icons';
import { ThemedText } from './themed-text';

const STEP = 8;
const MONEY_IN = new Set<Transaction['type']>(['income', 'adjust_up', 'debt_in']);

/** The latest transactions of the household, or those of a past cycle, on Home. */
export function RecentTransactions({ span }: { span?: { from: string; to: string } }) {
  const key = span?.from ?? '';
  // How many are shown, starting over on another cycle.
  const [more, setMore] = useState({ key, count: STEP });
  const count = more.key === key ? more.count : STEP;
  // One more than shown tells whether there is more to load.
  const { data, failed, retry } = useLoaded(() => listTransactions(count + 1, span), onAccountsChanged, key);
  if (!data?.length) {
    return (
      <HomeSection
        title="Recent Transactions"
        emptyTitle={failed ? 'Could not load them' : data ? (span ? 'No transactions that month' : 'No transactions yet') : 'Loading…'}
        emptyHint={failed ? 'Open the app again to retry.' : 'Your latest income and expenses will show up here.'}
      />
    );
  }
  return (
    <View style={styles.section}>
      <ThemedText variant="headline">Recent Transactions</ThemedText>
      {data.slice(0, count).map((t) => (
        <TransactionRow key={t.id} item={t} />
      ))}
      {data.length > count ? (
        <Button
          title="Load more"
          variant="secondary"
          small
          onPress={() => {
            setMore({ key, count: count + STEP });
            retry();
          }}
        />
      ) : null}
    </View>
  );
}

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
        <ThemedText variant="caption" style={styles.small}>
          {longDate(item.date)}
        </ThemedText>
        <ThemedText variant="bodyStrong" style={styles.headline}>
          {item.name}
        </ThemedText>
        <ThemedText variant="caption" style={styles.small} numberOfLines={2}>
          {`${headline} · ${account}`}
        </ThemedText>
      </View>
      <ThemedText variant="bodyStrong" numberOfLines={1} style={[styles.headline, styles.value, transfer ? styles.moved : incoming ? styles.incoming : styles.outgoing]}>
        {transfer ? '' : incoming ? '+' : '-'}
        {formatRupiah(item.amount)}
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.sm },
  pressed: { opacity: 0.8 },
  row: { ...floatingRow, flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.md },
  value: { marginLeft: 'auto', flexShrink: 0 },
  plain: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: radius.full, backgroundColor: palette.brandTint },
  // Narrower than the row, so the text keeps to the left and wraps there; the value stays at the right.
  // A long amount takes room from the text rather than breaking in two.
  text: { width: '55%', flexShrink: 1 },
  headline: { fontSize: 13, lineHeight: 18 },
  small: { fontSize: 11, lineHeight: 16 },
  incoming: { color: palette.success },
  outgoing: { color: palette.error },
  moved: { color: palette.transfer },
});
