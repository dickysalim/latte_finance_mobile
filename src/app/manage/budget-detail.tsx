import { useLocalSearchParams, type Href } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { budgetHistory, deleteBudget, getSetting, listBudgets, onPlanningChanged, updateBudget, type BudgetMonth } from '@/api';
import { AmountLine } from '@/components/accounts/lines';
import { DeleteLink } from '@/components/delete-link';
import { FixedLine, LineCard } from '@/components/form/lines';
import { PageHeader } from '@/components/page-header';
import { BUDGET_SETTLE, BudgetCard, budgetColor, type BudgetRow } from '@/components/plans/budget-card';
import { CycleLines, useCycleDates } from '@/components/plans/budget-dates';
import { FormFooter } from '@/components/plans/form-footer';
import { GrowingBar } from '@/components/plans/growing-bar';
import { Screen } from '@/components/screen';
import { SkeletonRows, StateCard } from '@/components/state-card';
import { ThemedText } from '@/components/themed-text';
import { budgetEnding } from '@/lib/budget';
import { cycleName, longDate } from '@/lib/calendar';
import { householdToday } from '@/lib/dates';
import { formatRupiah, roundMoney } from '@/lib/money';
import { useDraft } from '@/lib/useDraft';
import { useLeaveGuard } from '@/lib/useLeaveGuard';
import { useLoaded } from '@/lib/useLoaded';
import { useRouter } from '@/lib/useRouter';
import { useSettling } from '@/lib/useSettling';
import { useSubmit } from '@/lib/useSubmit';
import { floatingRow, palette, radius } from '@/theme';

type Data = { item: BudgetRow; months: BudgetMonth[]; today: string };

type Line = { month: BudgetMonth; spent: number; note?: string };

/** What each cycle measures: its own, or on a date range everything spent up to the end of it. */
function cycleLines({ item, months }: Data): Line[] {
  if (item.period_type === 'monthly_cycle') return months.map((month) => ({ month, spent: month.spent }));
  let total = item.paid_offset;
  const oldestFirst = [...months].reverse().map((month) => {
    total += month.spent;
    return { month, spent: roundMoney(total), note: `${formatRupiah(month.spent)} spent this month` };
  });
  return oldestFirst.reverse();
}

/** One budget (story 32): the cycle running now, cycle by cycle, and its details changed in place. An ended one is only read. */
export default function BudgetScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const load = async (): Promise<Data> => {
    const [items, months, { cycle_start_day: startDay }, today] = await Promise.all([listBudgets(), budgetHistory(id!), getSetting(), householdToday()]);
    const item = items.find((b) => b.id === id);
    if (!item) throw new Error('not found');
    return { item: { ...item, startDay }, months, today };
  };
  const { data, failed, retry } = useLoaded(load, onPlanningChanged);
  const goBack = useLeaveGuard(false).back;
  if (data) return <Page key={JSON.stringify([data.item.amount, data.item.start_date, data.item.end_date, data.item.paid_offset])} {...data} />;
  return (
    <Screen align="top">
      <PageHeader title="Budget" onBack={goBack} />
      {failed ? <StateCard title="Could not load this budget" text="Check the connection and try again." onRetry={retry} /> : <SkeletonRows />}
    </Screen>
  );
}

function Page(data: Data) {
  const { item, months, today } = data;
  const router = useRouter();
  const { startDay } = item;
  const range = item.period_type === 'date_range';
  const ended = item.state === 'ended';
  const settled = useSettling([item], BUDGET_SETTLE);
  const dates = useCycleDates(startDay, today, item);
  const { draft, set, changed, dirty, reset } = useDraft({
    amount: String(item.amount),
    start: item.start_date,
    end: item.end_date ?? '',
    spent: item.paid_offset ? String(item.paid_offset) : '',
    startMonth: dates.monthOf(item.start_date),
    endMonth: item.end_date ? dates.monthOf(item.end_date) : '',
  });
  const leave = useLeaveGuard(dirty);
  const { errors, notice, busy, submit, clear } = useSubmit('Could not save the budget. Please try again.', { budget_exists: 'start_date' }, true);
  const edit = <K extends keyof typeof draft>(key: K, field: string) => clear(field, set(key));
  // A running budget is ended first; only one that is not running can be deleted.
  const ending = item.state === 'active' ? budgetEnding(item, today, startDay) : null;

  const save = () =>
    submit(
      {
        amount: Number(draft.amount) > 0 ? undefined : 'Enter the budget amount',
        end_date: range ? (!draft.end ? 'Choose the end date' : draft.end < draft.start ? 'Must be on or after the start date' : undefined) : draft.endMonth && draft.endMonth < draft.startMonth ? 'Cannot be before the start cycle' : undefined,
      },
      async () => {
        // Only the dates that were changed move: a cycle is saved as its first or last day.
        const moved = range
          ? { start_date: draft.start, end_date: draft.end, paid_offset: Number(draft.spent || 0) }
          : {
              ...(changed('startMonth') && { start_date: dates.cycleStart(draft.startMonth) }),
              ...(changed('endMonth') && { end_date: draft.endMonth ? dates.cycleEnd(draft.endMonth) : null }),
            };
        await updateBudget(item.id, { amount: Number(draft.amount), ...moved });
      },
    );

  const remove =
    item.state === 'active' ? (
      ending ? (
        <DeleteLink
          label="End Budget"
          title={`End the ${item.target_name} budget?`}
          message={ending.message}
          confirm="End Budget"
          fallback="Could not end the budget. Please try again."
          onDelete={async () => {
            await updateBudget(item.id, { end_date: ending.end_date });
            leave.done();
          }}
          onDone={leave.back}
        />
      ) : (
        <ThemedText variant="caption" style={styles.centered}>{`Ends ${longDate(item.end_date!)}. It can be deleted after that.`}</ThemedText>
      )
    ) : (
      <DeleteLink
        strong
        label="Delete Budget"
        title={`Delete the ${item.target_name} budget?`}
        message="What was spent stays in the history. This cannot be undone."
        fallback="Could not delete the budget. Please try again."
        onDelete={async () => {
          await deleteBudget(item.id);
          leave.done();
        }}
        onDone={() => router.dismissTo('/manage/budgets' as Href)}
      />
    );

  return (
    <Screen align="top" footer={ended ? undefined : <FormFooter dirty={dirty} busy={busy} notice={notice} onSave={() => void save()} />}>
      <PageHeader title="Budget" onBack={leave.back} undo={dirty ? { title: 'Undo all', onPress: reset } : null} />
      <View style={styles.page}>
        {ended ? (
          <ThemedText variant="caption" style={styles.centered}>
            Ended. It cannot be changed.
          </ThemedText>
        ) : null}
        <BudgetCard
          item={item}
          settled={settled(item)}
          // Only the cycle running now can be adjusted.
          adjust={!range && item.state === 'active' ? { title: 'Adjust This Cycle', onPress: () => router.push(`/manage/budget-adjust?id=${item.id}` as Href) } : undefined}
        />
        <ThemedText variant="label">Cycle by cycle</ThemedText>
        {months.length === 0 ? (
          <ThemedText variant="caption">Not started yet. It starts {longDate(item.start_date)}.</ThemedText>
        ) : (
          <View style={styles.cycles}>
            {cycleLines(data).map(({ month, spent, note }, i) => {
              const left = roundMoney(month.amount - spent);
              return (
                <View key={month.cycle_month} style={[styles.cycle, i > 0 && styles.divided]}>
                  <View style={styles.ends}>
                    <ThemedText variant="rowTitle">{cycleName(month.cycle_month, startDay)}</ThemedText>
                    <ThemedText variant="rowDetail">{month.adjusted ? 'Adjusted' : month.current ? 'This cycle' : ''}</ThemedText>
                  </View>
                  <ThemedText style={left < 0 && styles.over}>{left < 0 ? `Over by ${formatRupiah(-left)}` : `${formatRupiah(left)} left`}</ThemedText>
                  <GrowingBar ratio={spent / month.amount} color={budgetColor(spent / month.amount)} />
                  <ThemedText variant="caption">{`Spent ${formatRupiah(spent)} of ${formatRupiah(month.amount)}`}</ThemedText>
                  {note ? <ThemedText variant="caption">{note}</ThemedText> : null}
                </View>
              );
            })}
          </View>
        )}
        {item.paid_offset > 0 ? <ThemedText variant="caption">{`Includes ${formatRupiah(item.paid_offset)} spent before it was added here.`}</ThemedText> : null}
        <ThemedText variant="label">Details</ThemedText>
        <LineCard>
          {ended ? (
            <FixedLine key="amount" label="Amount" value={formatRupiah(item.amount)} start />
          ) : (
            <AmountLine key="amount" label="Amount" value={draft.amount} onChange={edit('amount', 'amount')} error={errors.amount} changed={changed('amount')} />
          )}
          <FixedLine key="on" label="Budget on" value={item.group_id ? 'Group' : 'Category'} start />
          <FixedLine key="target" label={item.group_id ? 'Group' : 'Category'} value={item.target_name} start />
          <FixedLine key="repeats" label="Repeats" value={range ? 'Date range' : 'Every month'} start />
          {ended ? (
            <FixedLine key="period" label="Period" value={range ? `${longDate(item.start_date)} to ${longDate(item.end_date!)}` : `${cycleName(draft.startMonth, startDay)} to ${cycleName(draft.endMonth, startDay)}`} start />
          ) : (
            <CycleLines key="dates" range={range} dates={dates} draft={draft} edit={edit} errors={errors} changed={changed} />
          )}
        </LineCard>
        {remove}
      </View>
      {leave.sheet}
    </Screen>
  );
}

const styles = StyleSheet.create({
  page: { gap: 12 },
  centered: { textAlign: 'center' },
  cycles: { ...floatingRow, borderRadius: radius.card },
  cycle: { gap: 4, padding: 14 },
  divided: { borderTopWidth: 1, borderTopColor: palette.surfacePressed },
  ends: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  over: { color: palette.error },
});
