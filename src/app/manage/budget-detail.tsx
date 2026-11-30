import { useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { budgetHistory, getSetting, listBudgets, onPlanningChanged, type Budget, type BudgetMonth } from '@/api';
import { BackButton } from '@/components/back-button';
import { Button } from '@/components/button';
import { GroupIcon } from '@/components/group-icon';
import { Notice } from '@/components/notice';
import { PanelHeader } from '@/components/panel-header';
import { ProgressBar } from '@/components/progress-bar';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { budgetPeriod } from '@/lib/budget';
import { cycleName, longDate } from '@/lib/calendar';
import { formatRupiah } from '@/lib/money';
import { useLoaded } from '@/lib/useLoaded';
import { floatingRow, palette, spacing } from '@/theme';

type Data = { item: Budget; months: BudgetMonth[]; startDay: number };

type Line = { month: BudgetMonth; spent: number; note?: string };

/** What each card measures: its own cycle, or on a date range everything spent up to the end of it. */
function lines({ item, months }: Data): Line[] {
  if (item.period_type === 'monthly_cycle') return months.map((month) => ({ month, spent: month.spent }));
  let total = item.paid_offset;
  const oldestFirst = [...months].reverse().map((month) => {
    total += month.spent;
    return { month, spent: Math.round(total * 100) / 100, note: `${formatRupiah(month.spent)} spent this month` };
  });
  return oldestFirst.reverse();
}

/** One budget, cycle by cycle (story 32). */
export default function BudgetDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const load = async (): Promise<Data> => {
    const [items, months, { cycle_start_day: startDay }] = await Promise.all([listBudgets(), budgetHistory(id!), getSetting()]);
    const item = items.find((b) => b.id === id);
    if (!item) throw new Error('not found');
    return { item, months, startDay };
  };
  const { data, failed, retry } = useLoaded(load, onPlanningChanged);
  const range = data?.item.period_type === 'date_range';

  return (
    <Screen
      align="top"
      footer={
        data ? (
          <>
            {/* Only the cycle running now can be adjusted. */}
            {!range && data.item.state === 'active' ? (
              <Button title="Adjust This Cycle" onPress={() => router.push(`/manage/budget-adjust?id=${id}` as Href)} />
            ) : null}
            <Button title="Edit Budget" variant="secondary" onPress={() => router.push(`/manage/budget-form?id=${id}` as Href)} />
          </>
        ) : undefined
      }
    >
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
          <View style={styles.row}>
            <GroupIcon icon={data.item.target_icon} color={data.item.color} />
            <View style={styles.grow}>
              <ThemedText variant="bodyStrong">{data.item.target_name}</ThemedText>
              <ThemedText variant="caption">{budgetPeriod(data.item, data.startDay)}</ThemedText>
            </View>
          </View>
          {data.months.length === 0 ? <ThemedText variant="caption">Not started yet. It starts {longDate(data.item.start_date)}.</ThemedText> : null}
          {lines(data).map(({ month, spent, note }) => {
            const left = month.amount - spent;
            return (
              <View key={month.cycle_month} style={styles.card}>
                <View style={styles.ends}>
                  <ThemedText variant="bodyStrong">{cycleName(month.cycle_month, data.startDay)}</ThemedText>
                  <ThemedText variant="caption">{month.adjusted ? 'Adjusted' : month.current ? 'This cycle' : ''}</ThemedText>
                </View>
                <ThemedText style={[styles.left, left < 0 && styles.over]}>
                  {left < 0 ? `Over by ${formatRupiah(-left)}` : `${formatRupiah(left)} left`}
                </ThemedText>
                <ProgressBar ratio={spent / month.amount} over={left < 0} />
                <ThemedText variant="caption">{`Spent ${formatRupiah(spent)} / ${formatRupiah(month.amount)}`}</ThemedText>
                {note ? <ThemedText variant="caption">{note}</ThemedText> : null}
              </View>
            );
          })}
          {data.item.paid_offset > 0 ? (
            <ThemedText variant="caption">{`Includes ${formatRupiah(data.item.paid_offset)} spent before it was added here.`}</ThemedText>
          ) : null}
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
  left: { fontSize: 14, lineHeight: 20 },
  over: { color: palette.error },
});
