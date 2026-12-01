import { useLocalSearchParams, type Href } from 'expo-router';
import { useState } from 'react';
import { StyleSheet } from 'react-native';

import { createBudget, deleteBudget, getSetting, listBudgets, listCategories, updateBudget, type Budget, type CategoryGroup } from '@/api';
import { BackButton } from '@/components/back-button';
import { Button } from '@/components/button';
import { ChoicePills } from '@/components/choice-pills';
import { DateField } from '@/components/date-field';
import { DeleteLink } from '@/components/delete-link';
import { categoryOptions } from '@/components/entity-selects';
import { GroupIcon } from '@/components/group-icon';
import { LoadGate } from '@/components/load-gate';
import { MoneyField } from '@/components/money-field';
import { Notice } from '@/components/notice';
import { OptionSelect } from '@/components/option-select';
import { PanelHeader } from '@/components/panel-header';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { budgetEnding } from '@/lib/budget';
import { cycleMonth, cycleName, daysOn, longDate, monthsOn } from '@/lib/calendar';
import { householdToday } from '@/lib/dates';
import { useGoBack } from '@/lib/useGoBack';
import { useSubmit } from '@/lib/useSubmit';
import { useRouter } from '@/lib/useRouter';

const TARGETS = [
  { value: 'group', label: 'Group' },
  { value: 'category', label: 'Category' },
] as const;
const PERIODS = [
  { value: 'monthly_cycle', label: 'Every month' },
  { value: 'date_range', label: 'Date range' },
] as const;

type Data = { groups: CategoryGroup[]; today: string; startDay: number; item?: Budget };

/** Add or edit a budget. What it is on and how it repeats cannot change afterwards. */
export default function BudgetFormScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const load = async (): Promise<Data> => {
    const [groups, today, { cycle_start_day: startDay }, items] = await Promise.all([listCategories(), householdToday(), getSetting(), id ? listBudgets() : []]);
    const item = items.find((b) => b.id === id);
    if (id && !item) throw new Error('not found');
    return { groups, today, startDay, item };
  };
  return (
    <LoadGate title={id ? 'Edit Budget' : 'Add Budget'} load={load} problem="Could not load this page. Please try again.">
      {(data) => <Form {...data} />}
    </LoadGate>
  );
}

function Form({ groups, today, startDay, item }: Data) {
  const router = useRouter();
  const goBack = useGoBack();
  // A running budget is ended first; only one that is not running can be deleted.
  const ending = item?.state === 'active' ? budgetEnding(item, today, startDay) : null;
  const [target, setTarget] = useState<'category' | 'group'>('group');
  const [targetId, setTargetId] = useState<string | null>(null);
  const [period, setPeriod] = useState<Budget['period_type']>(item?.period_type ?? 'monthly_cycle');
  const [amount, setAmount] = useState(item ? String(item.amount) : '');
  const [start, setStart] = useState(item?.start_date ?? today);
  const [end, setEnd] = useState(item?.end_date ?? '');
  const [spent, setSpent] = useState(item?.paid_offset ? String(item.paid_offset) : '');
  const { errors, notice, busy, submit, clear } = useSubmit('Could not save the budget. Please try again.', { budget_exists: 'target' });
  const range = period === 'date_range';

  // A monthly budget is set by cycle, each named after the month it ends in; kept here by the month it starts in. An empty end month means no end.
  const monthOf = (date: string) => cycleMonth(date, startDay).slice(0, 7);
  const [startMonth, setStartMonth] = useState(monthOf(item?.start_date ?? today));
  const [endMonth, setEndMonth] = useState(item?.end_date ? monthOf(item.end_date) : '');
  const cycleStart = (month: string) => monthsOn(`${month}-01`, 0, startDay);
  const cycleEnd = (month: string) => daysOn(monthsOn(`${month}-01`, 1, startDay), -1);
  const nearby = Array.from({ length: 25 }, (_, i) => monthsOn(`${monthOf(today)}-01`, i - 12, 1).slice(0, 7));
  const months = [...new Set([...nearby, startMonth, endMonth].filter(Boolean))].sort().map((m) => ({ id: m, label: cycleName(m, startDay) }));

  const options =
    target === 'category'
      ? categoryOptions(groups, 'expense')
      : groups.filter((g) => g.type === 'expense').map((g) => ({ id: g.id, label: g.name, icon: <GroupIcon icon={g.icon} color={g.color} size={32} /> }));

  const save = () =>
    submit(
      {
        target: item || targetId ? undefined : `Choose a ${target}`,
        amount: Number(amount) > 0 ? undefined : 'Enter the budget amount',
        end_date: range
          ? !end
            ? 'Choose the end date'
            : end < start
              ? 'Must be on or after the start date'
              : undefined
          : endMonth && endMonth < startMonth
            ? 'Cannot be before the start cycle'
            : undefined,
      },
      async () => {
        const dates = range
          ? { start_date: start, end_date: end, paid_offset: Number(spent || 0) }
          : { start_date: cycleStart(startMonth), end_date: endMonth ? cycleEnd(endMonth) : null };
        if (item) await updateBudget(item.id, { amount: Number(amount), ...dates });
        else {
          const on = target === 'category' ? { category_id: targetId! } : { group_id: targetId! };
          await createBudget({ ...on, period_type: period, amount: Number(amount), ...dates });
        }
      },
    );

  return (
    <Screen
      align="top"
      footer={
        <>
          {notice ? <Notice tone="error">{notice}</Notice> : null}
          <Button title={item ? 'Save' : 'Add Budget'} loading={busy} onPress={() => void save()} />
        </>
      }
    >
      <PanelHeader title={item ? 'Edit Budget' : 'Add Budget'} left={<BackButton />} />
      {item ? null : (
        <ChoicePills
          label="Budget on"
          options={TARGETS}
          value={target}
          onChange={(next) => {
            setTarget(next);
            setTargetId(null);
          }}
        />
      )}
      <OptionSelect
        label={item ? (item.group_id ? 'Group' : 'Category') : target === 'category' ? 'Category' : 'Group'}
        options={options}
        value={targetId}
        onChange={clear('target', setTargetId)}
        error={errors.target}
        disabled={!!item}
        text={item?.target_name}
        icon={item ? <GroupIcon icon={item.target_icon} color={item.color} size={32} /> : options.find((o) => o.id === targetId)?.icon}
      />
      {item ? null : <ChoicePills label="Repeats" options={PERIODS} value={period} onChange={setPeriod} />}
      <MoneyField label="Budget amount (Rp)" value={amount} onChange={clear('amount', setAmount)} error={errors.amount} />
      {range ? (
        <>
          <DateField label="Start date" value={start} onChange={clear('start_date', setStart)} error={errors.start_date} future />
          <DateField label="End date" value={end} onChange={clear('end_date', setEnd)} error={errors.end_date} future />
          <MoneyField label="Already spent (Rp)" value={spent} onChange={clear('paid_offset', setSpent)} error={errors.paid_offset} hint="Spent before you added it here. Optional." />
        </>
      ) : (
        <>
          <OptionSelect
            label="Start Cycle"
            noun="month"
            options={months}
            value={startMonth}
            onChange={clear('start_date', setStartMonth)}
            error={errors.start_date}
            hint={`From ${longDate(cycleStart(startMonth))}.`}
          />
          <OptionSelect
            label="End Cycle"
            noun="month"
            options={[{ id: '', label: 'No end' }, ...months]}
            value={endMonth}
            onChange={clear('end_date', setEndMonth)}
            error={errors.end_date}
            hint={endMonth ? `Until ${longDate(cycleEnd(endMonth))}.` : 'Repeats until you end it.'}
          />
        </>
      )}
      {item?.state === 'active' ? (
        ending ? (
          <DeleteLink
            label="End Budget"
            title={`End the ${item.target_name} budget?`}
            message={ending.message}
            confirm="End Budget"
            fallback="Could not end the budget. Please try again."
            onDelete={() => updateBudget(item.id, { end_date: ending.end_date })}
            onDone={goBack}
          />
        ) : (
          <ThemedText variant="caption" style={styles.center}>
            {`Ends ${longDate(item.end_date!)}. It can be deleted after that.`}
          </ThemedText>
        )
      ) : item ? (
        <DeleteLink
          label="Delete Budget"
          title={`Delete the ${item.target_name} budget?`}
          message="What was spent stays in the history. This cannot be undone."
          fallback="Could not delete the budget. Please try again."
          onDelete={() => deleteBudget(item.id)}
          // Past the budget's own page, which has nothing left to show.
          onDone={() => router.dismissTo('/manage/budgets' as Href)}
        />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { textAlign: 'center' },
});
