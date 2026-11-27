import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { createBudget, deleteBudget, listBudgets, listCategories, updateBudget, type Budget, type CategoryGroup } from '@/api';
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
import { householdToday } from '@/lib/dates';
import { useGoBack } from '@/lib/useGoBack';
import { useSubmit } from '@/lib/useSubmit';

const TARGETS = [
  { value: 'category', label: 'Category' },
  { value: 'group', label: 'Group' },
] as const;
const PERIODS = [
  { value: 'monthly_cycle', label: 'Every month' },
  { value: 'date_range', label: 'Date range' },
] as const;

type Data = { groups: CategoryGroup[]; today: string; item?: Budget };

/** Add or edit a budget. What it is on and how it repeats cannot change afterwards. */
export default function BudgetFormScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const load = async (): Promise<Data> => {
    const [groups, today, items] = await Promise.all([listCategories(), householdToday(), id ? listBudgets() : []]);
    const item = items.find((b) => b.id === id);
    if (id && !item) throw new Error('not found');
    return { groups, today, item };
  };
  return (
    <LoadGate title={id ? 'Edit Budget' : 'Add Budget'} load={load} problem="Could not load this page. Please try again.">
      {(data) => <Form {...data} />}
    </LoadGate>
  );
}

function Form({ groups, today, item }: Data) {
  const goBack = useGoBack();
  const [target, setTarget] = useState<'category' | 'group'>('category');
  const [targetId, setTargetId] = useState<string | null>(null);
  const [period, setPeriod] = useState<Budget['period_type']>(item?.period_type ?? 'monthly_cycle');
  const [amount, setAmount] = useState(item ? String(item.amount) : '');
  const [start, setStart] = useState(item?.start_date ?? today);
  const [end, setEnd] = useState(item?.end_date ?? '');
  const [spent, setSpent] = useState(item?.paid_offset ? String(item.paid_offset) : '');
  const { errors, notice, busy, submit, clear } = useSubmit('Could not save the budget. Please try again.', { budget_exists: 'target' });
  const range = period === 'date_range';

  const options =
    target === 'category'
      ? categoryOptions(groups, 'expense')
      : groups.filter((g) => g.type === 'expense').map((g) => ({ id: g.id, label: g.name, icon: <GroupIcon icon={g.icon} color={g.color} size={32} /> }));

  const save = () =>
    submit(
      {
        target: item || targetId ? undefined : `Choose a ${target}`,
        amount: Number(amount) > 0 ? undefined : 'Enter the budget amount',
        end_date: !range ? undefined : !end ? 'Choose the end date' : end < start ? 'Must be on or after the start date' : undefined,
      },
      async () => {
        const dates = range ? { start_date: start, end_date: end, paid_offset: Number(spent || 0) } : {};
        if (item) await updateBudget(item.id, { amount: Number(amount), ...dates });
        else {
          const on = target === 'category' ? { category_id: targetId! } : { group_id: targetId! };
          await createBudget({ ...on, period_type: period, start_date: today, amount: Number(amount), ...dates });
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
      />
      {item ? null : <ChoicePills label="Repeats" options={PERIODS} value={period} onChange={setPeriod} />}
      <MoneyField label="Budget amount (Rp)" value={amount} onChange={clear('amount', setAmount)} error={errors.amount} />
      {range ? (
        <>
          <DateField label="Start date" value={start} onChange={clear('start_date', setStart)} error={errors.start_date} future />
          <DateField label="End date" value={end} onChange={clear('end_date', setEnd)} error={errors.end_date} future />
          <MoneyField label="Already spent (Rp)" value={spent} onChange={clear('paid_offset', setSpent)} error={errors.paid_offset} hint="Spent before you added it here. Optional." />
        </>
      ) : null}
      {item ? (
        <DeleteLink
          label="Delete Budget"
          title={`Delete the ${item.target_name} budget?`}
          message="What was spent stays in the history. This cannot be undone."
          fallback="Could not delete the budget. Please try again."
          onDelete={() => deleteBudget(item.id)}
          onDone={goBack}
        />
      ) : null}
    </Screen>
  );
}
