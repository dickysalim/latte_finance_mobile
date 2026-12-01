import { useLocalSearchParams, type Href } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { listLendBorrow, onPlanningChanged, reopenLendBorrow } from '@/api';
import { BackButton } from '@/components/back-button';
import { Button } from '@/components/button';
import { GroupIcon } from '@/components/group-icon';
import { Notice } from '@/components/notice';
import { PanelHeader } from '@/components/panel-header';
import { ProgressBar } from '@/components/progress-bar';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { longDate } from '@/lib/calendar';
import { toFormProblem } from '@/lib/errors';
import { DIRECTION, lendBorrowStatus } from '@/lib/lendBorrow';
import { formatRupiah } from '@/lib/money';
import { useLoaded } from '@/lib/useLoaded';
import { floatingRow, palette, spacing } from '@/theme';
import { useRouter } from '@/lib/useRouter';

/** One thing lent or borrowed: where it stands and what was paid back. */
export default function LendBorrowDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const load = async () => {
    const item = (await listLendBorrow()).find((r) => r.id === id);
    if (!item) throw new Error('not found');
    return item;
  };
  const { data: item, failed, retry } = useLoaded(load, onPlanningChanged);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const way = item ? DIRECTION[item.direction] : null;

  async function reopen() {
    setBusy(true);
    setProblem(null);
    try {
      await reopenLendBorrow(id!);
    } catch (e) {
      setProblem(toFormProblem(e).message ?? 'Could not reopen it. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen
      align="top"
      footer={
        item && way ? (
          <>
            {problem ? <Notice tone="error">{problem}</Notice> : null}
            {item.state === 'written_off' ? (
              <Button title="Reopen" loading={busy} onPress={() => void reopen()} />
            ) : (
              <>
                {item.state === 'open' ? (
                  <Button title={way.actionLong} onPress={() => router.push(`/manage/pay?kind=debt&id=${id}` as Href)} />
                ) : null}
                <Button title="Edit" variant="secondary" onPress={() => router.push(`/manage/lend-borrow-form?id=${id}` as Href)} />
              </>
            )}
          </>
        ) : undefined
      }
    >
      <PanelHeader title="Lend & Borrow" left={<BackButton />} />
      {failed ? (
        <>
          <Notice tone="error">Could not load this page. Please try again.</Notice>
          <Button title="Try again" variant="secondary" onPress={retry} />
        </>
      ) : !item || !way ? (
        <ActivityIndicator color={palette.brand} />
      ) : (
        <>
          <View style={styles.row}>
            <GroupIcon icon={way.icon} color={way.color} />
            <View style={styles.grow}>
              <ThemedText variant="bodyStrong">{item.name}</ThemedText>
              <ThemedText variant="caption">{`${way.label} ${item.direction === 'lend' ? 'to' : 'from'} ${item.person_name} · ${longDate(item.date)}`}</ThemedText>
            </View>
          </View>
          {item.description ? <ThemedText>{item.description}</ThemedText> : null}
          <View style={styles.card}>
            <View style={styles.ends}>
              <ThemedText variant="bodyStrong">{`${formatRupiah(item.remaining)} left`}</ThemedText>
              <ThemedText variant="caption" style={item.overdue && styles.late}>
                {lendBorrowStatus(item)}
              </ThemedText>
            </View>
            <ProgressBar ratio={item.paid / item.amount} />
            <ThemedText variant="caption">{`Paid back ${formatRupiah(item.paid)} / ${formatRupiah(item.amount)}`}</ThemedText>
            {item.paid_offset > 0 ? (
              <ThemedText variant="caption">{`Includes ${formatRupiah(item.paid_offset)} paid back before it was added here.`}</ThemedText>
            ) : null}
            <ThemedText variant="caption">
              {item.recorded ? `Counted in the balance of ${item.account_name}.` : 'The amount itself was not counted in any balance.'}
            </ThemedText>
          </View>
          <ThemedText variant="label">Payments</ThemedText>
          {item.payments.length === 0 ? (
            <ThemedText variant="caption" style={styles.empty}>
              No payments yet.
            </ThemedText>
          ) : null}
          {item.payments.map((p) => (
            <View key={p.id} style={[styles.card, styles.ends]}>
              <View>
                <ThemedText variant="rowTitle">{longDate(p.date)}</ThemedText>
                <ThemedText variant="rowDetail">{p.account_name}</ThemedText>
              </View>
              <ThemedText variant="rowTitle">{formatRupiah(p.amount)}</ThemedText>
            </View>
          ))}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  grow: { flex: 1 },
  card: { ...floatingRow, padding: spacing.md, gap: spacing.sm },
  ends: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.sm },
  late: { color: palette.error },
  empty: { textAlign: 'center' },
});
