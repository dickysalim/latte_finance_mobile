import { useState } from 'react';

import {
  createTransaction,
  createTransfer,
  listAccounts,
  listCategories,
  type Account,
  type CategoryGroup,
} from '@/api';
import { BackButton } from '@/components/back-button';
import { Button } from '@/components/button';
import { Checkbox } from '@/components/checkbox';
import { ChoicePills } from '@/components/choice-pills';
import { DateField } from '@/components/date-field';
import { AccountSelect, CategorySelect } from '@/components/entity-selects';
import { LimitWarning } from '@/components/limit-warning';
import { LoadGate } from '@/components/load-gate';
import { MoneyField } from '@/components/money-field';
import { Notice } from '@/components/notice';
import { PanelHeader } from '@/components/panel-header';
import { Screen } from '@/components/screen';
import { TextField } from '@/components/text-field';
import { spendWarning } from '@/lib/cardLimit';
import { householdToday } from '@/lib/dates';
import { useSubmit } from '@/lib/useSubmit';

type Data = { accounts: Account[]; groups: CategoryGroup[]; today: string };

const TYPES = [
  { value: 'expense', label: 'Expense' },
  { value: 'income', label: 'Income' },
  { value: 'transfer', label: 'Transfer' },
] as const;
type Type = (typeof TYPES)[number]['value'];

const load = async (): Promise<Data> => {
  const [accounts, groups, today] = await Promise.all([listAccounts(), listCategories(), householdToday()]);
  return { accounts, groups, today };
};

/** Add Transaction (stories 22, 23, 25): an expense, an income or a transfer between two accounts. */
export default function NewTransactionScreen() {
  return (
    <LoadGate title="Add Transaction" load={load} problem="Could not load this page. Please try again.">
      {(data) => <Form {...data} />}
    </LoadGate>
  );
}

function Form({ accounts, groups, today }: Data) {
  const [type, setType] = useState<Type>('expense');
  const [amount, setAmount] = useState('');
  const [name, setName] = useState('');
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [accountId, setAccountId] = useState<string | null>(null);
  const [toId, setToId] = useState<string | null>(null);
  const [date, setDate] = useState(today);
  const [description, setDescription] = useState('');
  const [flagged, setFlagged] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [term, setTerm] = useState('');
  const { errors, notice, busy, submit, clear } = useSubmit('Could not save. Please try again.');

  const transfer = type === 'transfer';
  const account = accounts.find((a) => a.id === accountId);
  const installments = type === 'expense' && account?.type === 'credit_card';
  // Spending or moving money out of a card may take it over its limit, which warns and does not stop.
  const warning = type === 'income' ? null : spendWarning(account, Number(amount));
  // A category only counts while it fits the type picked.
  const fits = !transfer && groups.some((g) => g.type === type && g.categories.some((c) => c.id === categoryId));
  const category = fits ? categoryId : null;

  const save = () =>
    submit(
      {
        amount: Number(amount) > 0 ? undefined : 'Enter the amount',
        name: name.trim() ? undefined : 'Enter a name',
        category_id: transfer || category ? undefined : 'Choose a category',
        account_id: accountId ? undefined : 'Choose an account',
        to_account_id: !transfer ? undefined : !toId ? 'Choose an account' : toId === accountId ? 'Choose two different accounts' : undefined,
      },
      async () => {
        const entry = { date, name: name.trim(), description: description.trim(), amount: Number(amount) };
        if (type === 'transfer') return createTransfer({ ...entry, from_account_id: accountId!, to_account_id: toId! });
        await createTransaction({
          ...entry,
          type,
          category_id: category!,
          account_id: accountId!,
          installment_term: installments ? Number(term || 0) : 0,
          flagged,
          exclude_from_pnl: hidden,
        });
      },
    );

  return (
    <Screen
      align="top"
      footer={
        <>
          {warning ? <LimitWarning {...warning} /> : null}
          {notice ? <Notice tone="error">{notice}</Notice> : null}
          <Button title="Add" loading={busy} onPress={() => void save()} />
        </>
      }
    >
      <PanelHeader title="Add Transaction" left={<BackButton />} />
      <ChoicePills options={TYPES} value={type} onChange={setType} />
      <MoneyField label="Amount (Rp)" value={amount} onChange={clear('amount', setAmount)} error={errors.amount} />
      <TextField label="Name" value={name} onChangeText={clear('name', setName)} error={errors.name} maxLength={100} counter autoCapitalize="sentences" />
      {type === 'transfer' ? null : (
        <CategorySelect groups={groups} type={type} value={category} onChange={clear('category_id', setCategoryId)} error={errors.category_id} />
      )}
      <AccountSelect label={transfer ? 'From Account' : 'Account'} accounts={accounts} value={accountId} onChange={clear('account_id', setAccountId)} error={errors.account_id} />
      {transfer ? (
        <AccountSelect label="To Account" accounts={accounts} value={toId} onChange={clear('to_account_id', setToId)} error={errors.to_account_id} />
      ) : null}
      <DateField label="Date" value={date} onChange={clear('date', setDate)} error={errors.date} />
      <TextField label="Description (optional)" value={description} onChangeText={setDescription} error={errors.description} maxLength={500} counter multiline />
      {transfer ? null : (
        <>
          <Checkbox label="Flag it" checked={flagged} onToggle={() => setFlagged((f) => !f)} />
          <Checkbox label="Hide from calculations" checked={hidden} onToggle={() => setHidden((h) => !h)} />
        </>
      )}
      {/* Last in the form, so nothing moves when it comes or goes. */}
      {installments ? (
        <MoneyField label="Installments (months)" value={term} onChange={clear('installment_term', setTerm)} error={errors.installment_term} hint="Optional. 0 for paid in full." whole />
      ) : null}
    </Screen>
  );
}
