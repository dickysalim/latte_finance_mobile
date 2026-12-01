import { useLocalSearchParams, type Href } from 'expo-router';
import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { getTransaction, listMembers, onAccountsChanged, type Transaction } from '@/api';
import { BackButton } from '@/components/back-button';
import { Button } from '@/components/button';
import { GroupIcon } from '@/components/group-icon';
import { Notice } from '@/components/notice';
import { PanelHeader } from '@/components/panel-header';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { TypePill } from '@/components/type-pill';
import { longDate } from '@/lib/calendar';
import { isMoneyIn, kindOf } from '@/lib/history';
import { formatRupiah } from '@/lib/money';
import { displayName } from '@/lib/displayName';
import { useLoaded } from '@/lib/useLoaded';
import { floatingRow, palette, spacing } from '@/theme';
import { useRouter } from '@/lib/useRouter';

type Data = { item: Transaction; createdBy: string };

/** Everything about one transaction. Changing it is a page of its own. */
export default function TransactionDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const load = async (): Promise<Data> => {
    const [item, members] = await Promise.all([getTransaction(id!), listMembers()]);
    if (!item) throw new Error('not found');
    const member = members.find((m) => m.user_id === item.created_by);
    return { item, createdBy: member ? displayName(member.name) : 'Former member' };
  };
  const { data, failed, retry } = useLoaded(load, onAccountsChanged);

  return (
    <Screen align="top">
      <PanelHeader
        title="Transaction"
        left={<BackButton />}
        right={data ? <Button title="Edit" variant="outline" compact onPress={() => router.push(`/transaction-edit?id=${id}` as Href)} /> : null}
      />
      {failed ? (
        <>
          <Notice tone="error">Could not load this transaction. Please try again.</Notice>
          <Button title="Try again" variant="secondary" onPress={retry} />
        </>
      ) : !data ? (
        <ActivityIndicator color={palette.brand} />
      ) : (
        <Details {...data} />
      )}
    </Screen>
  );
}

function Details({ item, createdBy }: Data) {
  const transfer = kindOf(item) === 'transfer';
  const incoming = isMoneyIn(item);
  const yes = (value: boolean) => <ThemedText style={styles.value}>{value ? 'Yes' : 'No'}</ThemedText>;
  const text = (value: string) => <ThemedText style={styles.value}>{value}</ThemedText>;
  const withIcon = (icon: string | null, value: string) => (
    <View style={styles.withIcon}>
      {icon && item.group_color ? <GroupIcon icon={icon} color={item.group_color} size={28} /> : null}
      <ThemedText style={styles.shrink}>{value}</ThemedText>
    </View>
  );
  const cards: [string, ReactNode][][] = [
    [
      ['Date', text(longDate(item.date))],
      ['Vendor', text(item.vendor_name || '-')],
      ['Category', item.category_name ? withIcon(item.category_icon, item.category_name) : null],
      ['Group', item.group_name ? withIcon(item.group_icon, item.group_name) : null],
      [transfer ? 'From Account' : 'Account', text(item.account_name)],
      ['To Account', transfer && item.other_account_name ? text(item.other_account_name) : null],
    ],
    [
      ['Installments', item.installment_term ? text(`${item.installment_term} months`) : null],
      ['Flagged', yes(item.flagged)],
      ['Hidden from calculations', yes(item.exclude_from_pnl)],
      ['Created by', text(createdBy)],
      ['Created via Solms', yes(item.created_via_solms)],
    ],
  ];
  return (
    <>
      <View style={styles.type}>
        <TypePill type={item.type} />
      </View>
      <View style={styles.top}>
        <ThemedText variant="headline" style={styles.centered}>
          {item.name}
        </ThemedText>
        {item.description ? (
          <ThemedText variant="caption" style={styles.centered}>
            {item.description}
          </ThemedText>
        ) : null}
        <ThemedText variant="title" style={[styles.amount, !transfer && (incoming ? styles.in : styles.out), transfer && styles.moved]}>
          {transfer ? '' : incoming ? '+' : '-'}
          {formatRupiah(item.amount)}
        </ThemedText>
      </View>
      <Receipt id={item.receipt_id} />
      {cards.map((lines, index) => (
        <View key={index} style={styles.card}>
          {lines
            .filter(([, value]) => value)
            .map(([label, value], at) => (
              <View key={label} style={[styles.line, at > 0 && styles.divided]}>
                <ThemedText variant="caption">{label}</ThemedText>
                {value}
              </View>
            ))}
        </View>
      ))}
    </>
  );
}

/** The id is long, so it has the card's full width under its label. */
function Receipt({ id }: { id: string }) {
  const router = useRouter();
  const none = id === '-';
  return (
    <Pressable
      accessibilityRole={none ? undefined : 'button'}
      accessibilityLabel={none ? undefined : 'Open receipt'}
      disabled={none}
      onPress={() => router.push(`/manage/receipt-transactions?id=${encodeURIComponent(id)}` as Href)}
      style={[styles.card, styles.receipt, !none && styles.link]}
    >
      <View style={styles.shrink}>
        <ThemedText variant="caption">Receipt ID</ThemedText>
        <ThemedText style={[styles.receiptId, !none && styles.linkText]}>{id}</ThemedText>
      </View>
      {none ? null : <ThemedText style={styles.linkText}>›</ThemedText>}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  type: { alignItems: 'center' },
  top: { ...floatingRow, alignItems: 'center', gap: spacing.xs, paddingHorizontal: spacing.md, paddingVertical: spacing.lg },
  centered: { textAlign: 'center' },
  amount: { marginTop: spacing.sm },
  in: { color: palette.success },
  out: { color: palette.error },
  moved: { color: palette.transfer },
  card: { ...floatingRow, paddingHorizontal: spacing.md },
  line: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md, minHeight: 48, paddingVertical: spacing.sm },
  divided: { borderTopWidth: 1, borderTopColor: palette.appBorder },
  value: { flex: 1, textAlign: 'right' },
  link: { cursor: 'pointer' },
  receipt: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm, paddingVertical: spacing.sm },
  receiptId: { fontSize: 13, lineHeight: 20 },
  linkText: { color: palette.primary },
  withIcon: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: spacing.sm },
  shrink: { flexShrink: 1 },
});
