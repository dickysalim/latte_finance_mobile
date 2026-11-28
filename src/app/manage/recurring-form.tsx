import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import {
  createRecurring,
  deleteRecurring,
  listAccounts,
  listCategories,
  listRecurring,
  updateRecurring,
  type Account,
  type CategoryGroup,
  type Recurring,
} from '@/api';
import { BackButton } from '@/components/back-button';
import { Button } from '@/components/button';
import { Checkbox } from '@/components/checkbox';
import { ChoicePills } from '@/components/choice-pills';
import { DateField } from '@/components/date-field';
import { DeleteLink } from '@/components/delete-link';
import { AccountSelect, CategorySelect } from '@/components/entity-selects';
import { LimitWarning } from '@/components/limit-warning';
import { LoadGate } from '@/components/load-gate';
import { MoneyField } from '@/components/money-field';
import { Notice } from '@/components/notice';
import { PanelHeader } from '@/components/panel-header';
import { Screen } from '@/components/screen';
import { TextField } from '@/components/text-field';
import { spendWarning } from '@/lib/cardLimit';
import { useGoBack } from '@/lib/useGoBack';
import { useSubmit } from '@/lib/useSubmit';

const KINDS = [
  { value: 'expense', label: 'Bill' },
  { value: 'income', label: 'Income' },
] as const;

type Data = { accounts: Account[]; groups: CategoryGroup[]; item?: Recurring };

/** Add or edit a recurring bill or income. */
export default function RecurringFormScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const load = async (): Promise<Data> => {
    const [accounts, groups, items] = await Promise.all([listAccounts(), listCategories(), id ? listRecurring() : []]);
    const item = items.find((r) => r.id === id);
    if (id && !item) throw new Error('not found');
    return { accounts, groups, item };
  };
  return (
    <LoadGate title={id ? 'Edit Recurring' : 'Add Recurring'} load={load} problem="Could not load this page. Please try again.">
      {(data) => <Form {...data} />}
    </LoadGate>
  );
}

function Form({ accounts, groups, item }: Data) {
  const goBack = useGoBack();
  const [kind, setKind] = useState<Recurring['kind']>(item?.kind ?? 'expense');
  const [name, setName] = useState(item?.name ?? '');
  const [amount, setAmount] = useState(item?.amount ? String(item.amount) : '');
  const [categoryId, setCategoryId] = useState(item?.category_id ?? null);
  const [accountId, setAccountId] = useState(item?.account_id ?? null);
  const [day, setDay] = useState(item ? String(item.recurring_day) : '');
  const [auto, setAuto] = useState(item?.auto_settle ?? false);
  const [description, setDescription] = useState(item?.description ?? '');
  const [start, setStart] = useState(item?.start_date ?? '');
  const [end, setEnd] = useState(item?.end_date ?? '');
  const { errors, notice, busy, submit, clear } = useSubmit('Could not save. Please try again.', { recurring_name_taken: 'name' });
  const income = kind === 'income';

  // A card may go over its limit: this warns and does not stop.
  const warning = income ? null : spendWarning(accounts.find((a) => a.id === accountId), Number(amount));

  const save = () =>
    submit(
      {
        name: name.trim() ? undefined : 'Enter a name',
        category_id: categoryId ? undefined : 'Choose a category',
        account_id: accountId ? undefined : 'Choose an account',
        recurring_day: Number(day) >= 1 && Number(day) <= 31 ? undefined : 'Day must be 1 to 31',
        start_date: start ? undefined : 'Choose the start date',
        end_date: end && end < start ? 'Cannot be before the start date' : undefined,
      },
      async () => {
        const input = {
          name: name.trim(),
          description: description.trim(),
          recurring_day: Number(day),
          amount: Number(amount || 0),
          category_id: categoryId!,
          account_id: accountId!,
          auto_settle: auto,
          start_date: start,
          end_date: end || null,
        };
        await (item ? updateRecurring(item.id, input) : createRecurring(input));
      },
    );

  return (
    <Screen
      align="top"
      footer={
        <>
          {warning ? <LimitWarning {...warning} /> : null}
          {notice ? <Notice tone="error">{notice}</Notice> : null}
          <Button title={item ? 'Save' : 'Add Recurring'} loading={busy} onPress={() => void save()} />
        </>
      }
    >
      <PanelHeader title={item ? 'Edit Recurring' : 'Add Recurring'} left={<BackButton />} />
      {/* A bill cannot become an income, so the choice is only there when adding. */}
      {item ? null : (
        <ChoicePills
          options={KINDS}
          value={kind}
          onChange={(next) => {
            setKind(next);
            setCategoryId(null);
          }}
        />
      )}
      <TextField label="Name" value={name} onChangeText={clear('name', setName)} error={errors.name} maxLength={100} counter autoCapitalize="words" />
      <TextField label="Description" value={description} onChangeText={clear('description', setDescription)} error={errors.description} maxLength={500} counter multiline />
      <CategorySelect groups={groups} type={kind} value={categoryId} onChange={clear('category_id', setCategoryId)} error={errors.category_id} />
      <AccountSelect
        label="Default Account"
        accounts={accounts}
        value={accountId}
        onChange={clear('account_id', setAccountId)}
        error={errors.account_id}
      />
      <MoneyField label="Amount (Rp)" value={amount} onChange={clear('amount', setAmount)} error={errors.amount} hint="Leave empty if it varies." />
      <Checkbox label={income ? 'Arrives automatically' : 'Auto debit'} checked={auto} onToggle={() => setAuto((v) => !v)} />
      <MoneyField
        label="Day of the month"
        value={day}
        onChange={clear('recurring_day', setDay)}
        error={errors.recurring_day}
        hint="1 to 31."
        whole
      />
      <DateField label="Start date" value={start} onChange={clear('start_date', setStart)} error={errors.start_date} future />
      <DateField label="End date" value={end} onChange={clear('end_date', setEnd)} onClear={() => clear('end_date', setEnd)('')} error={errors.end_date} hint="Optional." future />
      {item ? (
        <DeleteLink
          label="Delete Recurring"
          title={`Delete ${item.name}?`}
          message="Past payments stay in the history. This cannot be undone."
          fallback="Could not delete it. Please try again."
          onDelete={() => deleteRecurring(item.id)}
          onDone={goBack}
        />
      ) : null}
    </Screen>
  );
}
