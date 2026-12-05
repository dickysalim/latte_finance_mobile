import { useLocalSearchParams, type Href } from 'expo-router';
import { ActivityIndicator } from 'react-native';

import { budgetHistory, getSetting, listBudgets, listTransactionsBetween, onAccountsChanged, onPlanningChanged, type Transaction } from '@/api';
import { BackButton } from '@/components/back-button';
import { BudgetCard, type BudgetRow } from '@/components/plans/budget-card';
import { Button } from '@/components/button';
import { CategoryList } from '@/components/history-list';
import { Notice } from '@/components/notice';
import { PanelHeader } from '@/components/panel-header';
import { TransactionRow } from '@/components/transaction-row';
import { Screen } from '@/components/screen';
import { useRouter } from '@/lib/useRouter';
import { ThemedText } from '@/components/themed-text';
import { longDate } from '@/lib/calendar';
import { useLoaded } from '@/lib/useLoaded';
import { palette } from '@/theme';

type Data = { item: BudgetRow; rows: Transaction[]; from: string; to: string };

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
    return { item: { ...item, startDay }, rows, from: month.start, to: month.end };
  };
  const { data, failed, retry } = useLoaded(load, subscribe);

  return (
    <Screen align="top">
      <PanelHeader title="Budget" left={<BackButton />} />
      {failed ? (
        <>
          <Notice tone="error">Could not load this budget. Please try again.</Notice>
          <Button title="Try again" variant="secondary" onPress={retry} />
        </>
      ) : !data ? (
        <ActivityIndicator color={palette.brand} />
      ) : (
        <>
          <BudgetCard item={data.item} onPress={() => router.push(`/manage/budget-detail?id=${data.item.id}` as Href)} />
          <ThemedText variant="caption">{`${longDate(data.from)} to ${longDate(data.to)}`}</ThemedText>
          {!data.rows.length ? (
            <ThemedText variant="caption">No transactions in this cycle.</ThemedText>
          ) : data.item.group_id ? (
            // A budget on a group spans categories: those first.
            <CategoryList key={data.from} rows={data.rows} />
          ) : (
            data.rows.map((t) => <TransactionRow key={t.id} item={t} />)
          )}
        </>
      )}
    </Screen>
  );
}
