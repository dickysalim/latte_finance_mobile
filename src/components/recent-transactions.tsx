import { StyleSheet, View } from 'react-native';

import { listTransactions, onAccountsChanged, type Transaction } from '@/api';
import { longDate } from '@/lib/calendar';
import { formatRupiah } from '@/lib/money';
import { useLoaded } from '@/lib/useLoaded';
import { floatingRow, palette, radius, spacing } from '@/theme';
import { GroupIcon } from './group-icon';
import { HomeSection } from './home-section';
import { SwapIcon } from './icons';
import { ThemedText } from './themed-text';

const COUNT = 5;
const MONEY_IN = new Set<Transaction['type']>(['income', 'adjust_up', 'debt_in']);

const load = () => listTransactions(COUNT);

/** The latest transactions of the household, on Home. Read only. */
export function RecentTransactions() {
  const { data, failed } = useLoaded(load, onAccountsChanged);
  if (!data?.length) {
    return (
      <HomeSection
        title="Recent Transactions"
        emptyTitle={failed ? 'Could not load them' : data ? 'No transactions yet' : 'Loading…'}
        emptyHint={failed ? 'Open the app again to retry.' : 'Your latest income and expenses will show up here.'}
      />
    );
  }
  return (
    <View style={styles.section}>
      <ThemedText variant="headline">Recent Transactions</ThemedText>
      {data.map((t) => (
        <Row key={t.id} item={t} />
      ))}
    </View>
  );
}

function Row({ item }: { item: Transaction }) {
  const transfer = item.type === 'transfer_out' || item.type === 'transfer_in';
  const incoming = MONEY_IN.has(item.type);
  const where = transfer ? `${item.account_name} to ${item.other_account_name}` : [item.category_name, item.account_name].filter(Boolean).join(' · ');
  return (
    <View style={styles.row}>
      {item.category_icon && item.group_color ? (
        <GroupIcon icon={item.category_icon} color={item.group_color} />
      ) : (
        <View style={styles.plain}>
          <SwapIcon color={palette.brand} />
        </View>
      )}
      <View style={styles.text}>
        <ThemedText variant="bodyStrong" numberOfLines={1}>
          {item.name}
        </ThemedText>
        <ThemedText variant="caption" numberOfLines={1}>
          {where}
        </ThemedText>
        <ThemedText variant="caption">{longDate(item.date)}</ThemedText>
      </View>
      <ThemedText variant="bodyStrong" style={incoming ? styles.incoming : undefined}>
        {transfer ? '' : incoming ? '+' : '-'}
        {formatRupiah(item.amount)}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.sm },
  row: { ...floatingRow, flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.md },
  plain: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: radius.full, backgroundColor: palette.brandTint },
  text: { flex: 1 },
  incoming: { color: palette.success },
});
