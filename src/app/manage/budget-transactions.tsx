import { useLocalSearchParams, type Href } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { budgetHistory, getSetting, listBudgets, listTransactionsBetween, onAccountsChanged, onPlanningChanged, type Transaction } from '@/api';
import { BackButton } from '@/components/back-button';
import { BudgetCard, type BudgetRow } from '@/components/plans/budget-card';
import { CycleList, CycleSkeleton } from '@/components/plans/cycle-list';
import { PanelHeader } from '@/components/panel-header';
import { Screen } from '@/components/screen';
import { useRouter } from '@/lib/useRouter';
import { StateCard } from '@/components/state-card';
import { ThemedText } from '@/components/themed-text';
import { longDate } from '@/lib/calendar';
import { useLoaded } from '@/lib/useLoaded';
import { spacing, stickyBottom } from '@/theme';

type Data = { item: BudgetRow; rows: Transaction[]; from: string; to: string; past: boolean };

function subscribe(listener: () => void) {
  const stops = [onPlanningChanged(listener), onAccountsChanged(listener)];
  return () => stops.forEach((stop) => stop());
}

/** The transactions counted on one budget in one cycle: the one holding `date`, or the current one. */
export default function BudgetTransactionsScreen() {
  const router = useRouter();
  const { id, date } = useLocalSearchParams<{ id?: string; date?: string }>();
  const load = async (): Promise<Data> => {
    const [items, months, { cycle_start_day: startDay }] = await Promise.all([listBudgets(date), budgetHistory(id!), getSetting()]);
    const item = items.find((b) => b.id === id);
    const month = months.find((m) => (date ? m.start <= date && date <= m.end : m.current));
    if (!item || !month) throw new Error('not found');
    // The same rows the worker adds up into "spent".
    const rows = (await listTransactionsBetween(month.start, month.end)).filter(
      (t) => t.type === 'expense' && !t.exclude_from_pnl && (item.category_id ? t.category_id === item.category_id : t.group_id === item.group_id),
    );
    return { item: { ...item, startDay }, rows, from: month.start, to: month.end, past: !month.current };
  };
  const { data, failed, retry } = useLoaded(load, subscribe);

  return (
    <Screen align="top">
      <View style={styles.page}>
        <PanelHeader title="Budget" left={<BackButton />} />
        {failed ? (
          <StateCard title="Could not load this budget" text="Check the connection and try again." onRetry={retry} />
        ) : !data ? (
          <CycleSkeleton />
        ) : (
          <>
            <BudgetCard item={data.item} past={data.past} onPress={() => router.push(`/manage/budget-detail?id=${data.item.id}` as Href)} />
            <ThemedText variant="caption" style={styles.dates}>{`${longDate(data.from)} to ${longDate(data.to)}`}</ThemedText>
            {data.rows.length ? (
              // A budget on a group spans categories: those first.
              <CycleList key={data.from} rows={data.rows} grouped={!!data.item.group_id} />
            ) : (
              <StateCard title="No transactions in this cycle." />
            )}
          </>
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  // 18 from the sides, and 46 clear under the last item.
  page: { gap: 12, paddingHorizontal: 2, marginBottom: stickyBottom - spacing.xl },
  dates: { textAlign: 'center' },
});
