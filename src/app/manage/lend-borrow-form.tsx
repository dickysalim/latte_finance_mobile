import { useLocalSearchParams, type Href } from 'expo-router';
import { useState } from 'react';

import {
  createLendBorrow,
  deleteLendBorrow,
  listAccounts,
  listLendBorrow,
  updateLendBorrow,
  writeOffLendBorrow,
  type Account,
  type LendBorrow,
} from '@/api';
import { BackButton } from '@/components/back-button';
import { Button } from '@/components/button';
import { Checkbox } from '@/components/checkbox';
import { ChoicePills } from '@/components/choice-pills';
import { DateField } from '@/components/date-field';
import { DeleteLink } from '@/components/delete-link';
import { AccountSelect } from '@/components/entity-selects';
import { LimitWarning } from '@/components/limit-warning';
import { LoadGate } from '@/components/load-gate';
import { MoneyField } from '@/components/money-field';
import { Notice } from '@/components/notice';
import { PanelHeader } from '@/components/panel-header';
import { Screen } from '@/components/screen';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import { spendWarning } from '@/lib/cardLimit';
import { householdToday } from '@/lib/dates';
import { formatRupiah } from '@/lib/money';
import { useGoBack } from '@/lib/useGoBack';
import { useSubmit } from '@/lib/useSubmit';
import { useRouter } from '@/lib/useRouter';

type Data = { accounts: Account[]; item?: LendBorrow; today: string };

const DIRECTIONS = [
  { value: 'lend', label: 'Lent' },
  { value: 'borrow', label: 'Borrowed' },
] as const;

/** Add or edit money lent or borrowed. */
export default function LendBorrowFormScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const load = async (): Promise<Data> => {
    const [accounts, records, today] = await Promise.all([listAccounts(), id ? listLendBorrow() : [], householdToday()]);
    const item = records.find((r) => r.id === id);
    if (id && !item) throw new Error('not found');
    return { accounts, item, today };
  };
  return (
    <LoadGate title={id ? 'Edit' : 'Add Lend or Borrow'} load={load} problem="Could not load this page. Please try again.">
      {(data) => <Form {...data} />}
    </LoadGate>
  );
}

function Form({ accounts, item, today }: Data) {
  const router = useRouter();
  const goBack = useGoBack();
  const [direction, setDirection] = useState<LendBorrow['direction']>(item?.direction ?? 'lend');
  const [name, setName] = useState(item?.name ?? '');
  const [person, setPerson] = useState(item?.person_name ?? '');
  const [description, setDescription] = useState(item?.description ?? '');
  const [amount, setAmount] = useState(item ? String(item.amount) : '');
  const [date, setDate] = useState(item?.date ?? today);
  const [dueDate, setDueDate] = useState(item?.due_date ?? '');
  const [accountId, setAccountId] = useState(item?.account_id ?? null);
  const [record, setRecord] = useState(item?.recorded ?? true);
  const [hidden, setHidden] = useState(item?.exclude_from_pnl ?? true);
  const [offset, setOffset] = useState(item?.paid_offset ? String(item.paid_offset) : '');
  const { errors, notice, busy, submit, clear } = useSubmit('Could not save. Please try again.', { below_repaid: 'amount' });

  const lent = direction === 'lend';
  // Lending from a card spends on it; it may go over its limit, which warns and does not stop.
  const warning = !item && lent && record ? spendWarning(accounts.find((a) => a.id === accountId), Number(amount)) : null;
  const paidHere = item ? item.payments.reduce((sum, p) => sum + p.amount, 0) : 0;

  const save = () =>
    submit(
      {
        name: name.trim() ? undefined : 'Enter a name',
        person_name: person.trim() ? undefined : 'Enter who',
        amount: Number(amount) > 0 ? undefined : 'Enter the amount',
        account_id: accountId ? undefined : 'Choose an account',
        paid_offset: !record && Number(offset || 0) + paidHere > Number(amount) ? 'Cannot be more than the amount' : undefined,
        due_date: dueDate && dueDate < date ? 'Cannot be before the date' : undefined,
      },
      async () => {
        const input = {
          name: name.trim(),
          person_name: person.trim(),
          description: description.trim(),
          amount: Number(amount),
          date,
          due_date: dueDate || null,
          // Money counted in the balance moves in full: nothing was paid back before.
          paid_offset: record ? 0 : Number(offset || 0),
          account_id: accountId!,
          exclude_from_pnl: hidden,
        };
        await (item ? updateLendBorrow(item.id, input) : createLendBorrow({ ...input, direction, record_transaction: record }));
      },
    );

  return (
    <Screen
      align="top"
      footer={
        <>
          {warning ? <LimitWarning {...warning} /> : null}
          {notice ? <Notice tone="error">{notice}</Notice> : null}
          <Button title={item ? 'Save' : 'Add'} loading={busy} onPress={() => void save()} />
        </>
      }
    >
      <PanelHeader title={item ? 'Edit' : 'Add Lend or Borrow'} left={<BackButton />} />
      {item ? (
        <ThemedText variant="caption">{lent ? 'Money you lent.' : 'Money you borrowed.'}</ThemedText>
      ) : (
        <ChoicePills options={DIRECTIONS} value={direction} onChange={setDirection} />
      )}
      <TextField label="Name" value={name} onChangeText={clear('name', setName)} error={errors.name} maxLength={100} counter autoCapitalize="sentences" />
      <TextField
        label={lent ? 'Lent To' : 'Borrowed From'}
        value={person}
        onChangeText={clear('person_name', setPerson)}
        error={errors.person_name}
        maxLength={100}
        counter
        autoCapitalize="words"
      />
      <TextField label="Description" value={description} onChangeText={setDescription} error={errors.description} maxLength={500} counter multiline />
      <MoneyField
        label="Amount (Rp)"
        value={amount}
        onChange={clear('amount', setAmount)}
        error={errors.amount}
        hint={item?.recorded ? 'Changing the amount, date or account also changes the balance.' : undefined}
      />
      <DateField label="Date" value={date} onChange={clear('date', setDate)} error={errors.date} />
      <DateField label="Due Date" value={dueDate} onChange={clear('due_date', setDueDate)} error={errors.due_date} hint="Optional." future onClear={() => setDueDate('')} />
      <AccountSelect label="Account" accounts={accounts} value={accountId} onChange={clear('account_id', setAccountId)} error={errors.account_id} />
      {item ? null : (
        <Checkbox label={lent ? 'Take it from the account balance' : 'Add it to the account balance'} checked={record} onToggle={() => setRecord((r) => !r)} />
      )}
      {/* Last in the form, so nothing moves when it comes or goes. */}
      {record ? (
        <Checkbox label="Hide from calculations" checked={hidden} onToggle={() => setHidden((h) => !h)} />
      ) : (
        <MoneyField
          label="Already Paid Back (Rp)"
          value={offset}
          onChange={clear('paid_offset', setOffset)}
          error={errors.paid_offset}
          hint="Paid back before you added it here. Optional."
        />
      )}
      {item?.state === 'open' ? (
        <DeleteLink
          label="Write Off"
          title={`Write off ${item.name}?`}
          message={`${formatRupiah(item.remaining)} will no longer be expected. No balance changes. You can reopen it.`}
          confirm="Write Off"
          fallback="Could not write it off. Please try again."
          onDelete={() => writeOffLendBorrow(item.id)}
          onDone={goBack}
        />
      ) : null}
      {/* Only while nothing was paid back here, so a delete never undoes more than the amount itself. */}
      {item && item.payments.length === 0 ? (
        <DeleteLink
          label="Delete"
          title={`Delete ${item.name}?`}
          message={
            item.recorded
              ? `For a mistake. ${formatRupiah(item.amount)} ${lent ? 'returns to' : 'is taken back from'} ${item.account_name}. This cannot be undone.`
              : 'For a mistake. No balance changes. This cannot be undone.'
          }
          fallback="Could not delete it. Please try again."
          onDelete={() => deleteLendBorrow(item.id)}
          onDone={() => router.dismissTo('/manage/lend-borrow' as Href)}
        />
      ) : null}
    </Screen>
  );
}
