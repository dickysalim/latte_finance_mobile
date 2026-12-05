import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { createBudget, getSetting, listCategories, type Budget, type CategoryGroup } from '@/api';
import { AmountLine } from '@/components/accounts/lines';
import { BackButton } from '@/components/back-button';
import { CategoryLine, ListLine, SheetLine } from '@/components/form/choose';
import { LineCard } from '@/components/form/lines';
import { LoadGate } from '@/components/load-gate';
import { PanelHeader } from '@/components/panel-header';
import { CycleLines, useCycleDates, type BudgetDates } from '@/components/plans/budget-dates';
import { FormFooter } from '@/components/plans/form-footer';
import { Screen } from '@/components/screen';
import { householdToday } from '@/lib/dates';
import { useSubmit } from '@/lib/useSubmit';

const TARGETS = [
  { id: 'group', label: 'Group', text: 'A whole group, such as Food & Drink' },
  { id: 'category', label: 'Category', text: 'One category, such as Dining out' },
] as const;
const PERIODS = [
  { id: 'monthly_cycle', label: 'Every month', text: 'A fresh amount each cycle' },
  { id: 'date_range', label: 'Date range', text: 'One amount between two dates' },
] as const;

type Data = { groups: CategoryGroup[]; today: string; startDay: number };

const load = async (): Promise<Data> => {
  const [groups, today, { cycle_start_day: startDay }] = await Promise.all([listCategories(), householdToday(), getSetting()]);
  return { groups, today, startDay };
};

/** Add a budget (story 32). What it is on and how it repeats cannot change afterwards. */
export default function BudgetFormScreen() {
  return (
    <LoadGate title="Add Budget" load={load} problem="Could not load this page. Please try again.">
      {(data) => <Form {...data} />}
    </LoadGate>
  );
}

function Form({ groups, today, startDay }: Data) {
  const dates = useCycleDates(startDay, today);
  const [target, setTarget] = useState<(typeof TARGETS)[number]['id']>('group');
  const [targetId, setTargetId] = useState<string | null>(null);
  const [period, setPeriod] = useState<Budget['period_type']>('monthly_cycle');
  const [amount, setAmount] = useState('');
  const [when, setWhen] = useState<BudgetDates>({ start: today, end: '', spent: '', startMonth: dates.monthOf(today), endMonth: '' });
  const { errors, notice, busy, submit, clear } = useSubmit('Could not save the budget. Please try again.', { budget_exists: 'target' });
  const range = period === 'date_range';
  const expense = groups.filter((g) => g.type === 'expense');

  const save = () =>
    submit(
      {
        target: targetId ? undefined : `Choose a ${target}`,
        amount: Number(amount) > 0 ? undefined : 'Enter the budget amount',
        end_date: range ? (!when.end ? 'Choose the end date' : when.end < when.start ? 'Must be on or after the start date' : undefined) : when.endMonth && when.endMonth < when.startMonth ? 'Cannot be before the start cycle' : undefined,
      },
      async () => {
        const counted = range
          ? { start_date: when.start, end_date: when.end, paid_offset: Number(when.spent || 0) }
          : { start_date: dates.cycleStart(when.startMonth), end_date: when.endMonth ? dates.cycleEnd(when.endMonth) : null };
        const on = target === 'category' ? { category_id: targetId! } : { group_id: targetId! };
        await createBudget({ ...on, period_type: period, amount: Number(amount), ...counted });
      },
    );

  return (
    <Screen align="top" footer={<FormFooter add="Add Budget" busy={busy} notice={notice} onSave={() => void save()} />}>
      <PanelHeader title="Add Budget" left={<BackButton />} />
      <View style={styles.form}>
        <LineCard>
          <AmountLine key="amount" label="Amount" value={amount} onChange={clear('amount', setAmount)} error={errors.amount} />
          <SheetLine
            key="on"
            label="Budget on"
            options={TARGETS}
            value={target}
            onChange={(next) => {
              setTarget(next);
              clear('target', setTargetId)(null);
            }}
          />
          {target === 'category' ? (
            <CategoryLine key="category" label="Category" groups={expense} value={targetId} onChange={clear('target', setTargetId)} error={errors.target} />
          ) : (
            <ListLine key="group" label="Group" title="Choose Group" options={expense.map((g) => ({ id: g.id, label: g.name }))} value={targetId} onChange={clear('target', setTargetId)} error={errors.target} empty="Choose group" />
          )}
          <SheetLine key="repeats" label="Repeats" options={PERIODS} value={period} onChange={setPeriod} />
          <CycleLines key="dates" range={range} dates={dates} draft={when} errors={errors} edit={(key, field) => clear(field, (value: string) => setWhen((w) => ({ ...w, [key]: value })))} />
        </LineCard>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({ form: { gap: 12 } });
