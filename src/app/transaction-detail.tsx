import { useLocalSearchParams, useRouter, type Href } from 'expo-router';
import type { ReactNode } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { getTransaction, listMembers, onAccountsChanged, type Transaction } from '@/api';
import { BackButton } from '@/components/back-button';
import { Button } from '@/components/button';
import { GroupIcon } from '@/components/group-icon';
import { Notice } from '@/components/notice';
import { PanelHeader } from '@/components/panel-header';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { longDate } from '@/lib/calendar';
import { isMoneyIn, kindOf } from '@/lib/history';
import { formatRupiah } from '@/lib/money';
import { displayName } from '@/lib/displayName';
import { KINDS } from '@/lib/transactionKinds';
import { useLoaded } from '@/lib/useLoaded';
import { floatingRow, palette, radius, spacing } from '@/theme';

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
  const tone = tones[transfer ? 'moved' : item.type.startsWith('adjust') ? 'adjusted' : incoming ? 'in' : 'out'];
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
      [
        'Type',
        <View key="pill" style={[styles.pill, { backgroundColor: tone.surface }]}>
          <ThemedText variant="caption" style={{ color: tone.ink }}>
            {KINDS[item.type]}
          </ThemedText>
        </View>,
      ],
      ['Date', text(longDate(item.date))],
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

const tones = {
  in: { ink: palette.success, surface: palette.successSurface },
  out: { ink: palette.error, surface: palette.errorSurface },
  adjusted: { ink: palette.warning, surface: palette.warningSurface },
  moved: { ink: palette.transfer, surface: palette.brandTint },
};

const styles = StyleSheet.create({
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
  withIcon: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: spacing.sm },
  shrink: { flexShrink: 1 },
  pill: { paddingHorizontal: spacing.sm, paddingVertical: 2, borderRadius: radius.full },
});
