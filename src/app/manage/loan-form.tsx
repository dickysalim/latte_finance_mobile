import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { createLoan, deleteLoan, listAccounts, listCategories, listLoans, updateLoan, type Account, type CategoryGroup, type Loan } from '@/api';
import { BackButton } from '@/components/back-button';
import { Button } from '@/components/button';
import { DeleteLink } from '@/components/delete-link';
import { AccountSelect, CategorySelect } from '@/components/entity-selects';
import { LimitWarning } from '@/components/limit-warning';
import { LoadGate } from '@/components/load-gate';
import { MoneyField } from '@/components/money-field';
import { Notice } from '@/components/notice';
import { OptionSelect } from '@/components/option-select';
import { PanelHeader } from '@/components/panel-header';
import { Screen } from '@/components/screen';
import { SelectBox } from '@/components/select-box';
import { TextField } from '@/components/text-field';
import { longDate, monthsOn } from '@/lib/calendar';
import { spendWarning } from '@/lib/cardLimit';
import { householdToday } from '@/lib/dates';
import { useGoBack } from '@/lib/useGoBack';
import { useSubmit } from '@/lib/useSubmit';

type Data = { accounts: Account[]; groups: CategoryGroup[]; item?: Loan; today: string };

/** Add or edit a loan. */
export default function LoanFormScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const load = async (): Promise<Data> => {
    const [accounts, groups, items, today] = await Promise.all([listAccounts(), listCategories(), id ? listLoans() : [], householdToday()]);
    const item = items.find((l) => l.id === id);
    if (id && !item) throw new Error('not found');
    return { accounts, groups, item, today };
  };
  return (
    <LoadGate title={id ? 'Edit Loan' : 'Add Loan'} load={load} problem="Could not load this page. Please try again.">
      {(data) => <Form {...data} />}
    </LoadGate>
  );
}

function Form({ accounts, groups, item, today }: Data) {
  const goBack = useGoBack();
  const [name, setName] = useState(item?.name ?? '');
  const [categoryId, setCategoryId] = useState(item?.category_id ?? null);
  const [accountId, setAccountId] = useState(item?.account_id ?? null);
  const [payment, setPayment] = useState(item ? String(item.monthly_payment_amount) : '');
  const [total, setTotal] = useState(item ? String(item.total_terms) : '');
  const [offset, setOffset] = useState(item?.terms_paid_offset ? String(item.terms_paid_offset) : '');
  const [rate, setRate] = useState(item?.interest_rate ? String(item.interest_rate) : '');
  const [day, setDay] = useState(item ? String(item.payment_day) : '');
  const [picked, setPicked] = useState<string | null>(null);
  const { errors, notice, busy, submit, clear } = useSubmit('Could not save the loan. Please try again.', { loan_name_taken: 'name', loan_terms: 'total_terms' });

  // A card may go over its limit: this warns and does not stop.
  const warning = spendWarning(accounts.find((a) => a.id === accountId), Number(payment));

  // The first month not yet paid when the loan was added, by name. With the terms paid before then it gives the first payment date.
  // Payments made here do not move it.
  const dayNumber = Number(day);
  const dayOk = dayNumber >= 1 && dayNumber <= 31;
  const paidHere = item ? item.terms_paid - item.terms_paid_offset : 0;
  // A saved loan shows the one it has. A new one starts from the next due day still ahead, and can be changed.
  const assumed = item
    ? monthsOn(item.start_date, item.terms_paid_offset, item.payment_day).slice(0, 7)
    : dayOk
      ? monthsOn(today, monthsOn(today, 0, dayNumber) < today ? 1 : 0, 1).slice(0, 7)
      : null;
  const month = picked ?? assumed;
  const nearby = Array.from({ length: 25 }, (_, i) => monthsOn(today, i - 12, 1).slice(0, 7));
  const months = (month && !nearby.includes(month) ? [...nearby, month].sort() : nearby).map((id) => ({ id, label: longDate(`${id}-01`).slice(2) }));
  // The server takes the next unpaid date, which is later by the payments made here.
  const nextDue = dayOk && month ? monthsOn(`${month}-01`, paidHere, dayNumber) : undefined;
  const startedAt = dayOk && month && Number(total) > 0 ? monthsOn(`${month}-01`, -Number(offset || 0), dayNumber) : '';

  const save = () =>
    submit(
      {
        name: name.trim() ? undefined : 'Enter a name',
        monthly_payment_amount: Number(payment) > 0 ? undefined : 'Enter the monthly payment',
        category_id: categoryId ? undefined : 'Choose a category',
        account_id: accountId ? undefined : 'Choose an account',
        total_terms: Number(total) > 0 ? undefined : 'Enter the number of months',
        terms_paid_offset: Number(offset || 0) > Number(total) ? 'Cannot be more than the total terms' : undefined,
        payment_day: Number(day) >= 1 && Number(day) <= 31 ? undefined : 'Enter a day from 1 to 31',
      },
      async () => {
        const input = {
          name: name.trim(),
          category_id: categoryId!,
          account_id: accountId!,
          interest_rate: Number(rate || 0),
          monthly_payment_amount: Number(payment),
          total_terms: Number(total),
          terms_paid_offset: Number(offset || 0),
          payment_day: Number(day),
        };
        await (item ? updateLoan(item.id, { ...input, next_due: nextDue }) : createLoan({ ...input, next_due: nextDue }));
      },
    );

  return (
    <Screen
      align="top"
      footer={
        <>
          {warning ? <LimitWarning {...warning} /> : null}
          {notice ? <Notice tone="error">{notice}</Notice> : null}
          <Button title={item ? 'Save' : 'Add Loan'} loading={busy} onPress={() => void save()} />
        </>
      }
    >
      <PanelHeader title={item ? 'Edit Loan' : 'Add Loan'} left={<BackButton />} />
      <TextField label="Loan Name" value={name} onChangeText={clear('name', setName)} error={errors.name} maxLength={100} counter autoCapitalize="words" />
      <CategorySelect label="Loan Category" groups={groups} type="expense" value={categoryId} onChange={clear('category_id', setCategoryId)} error={errors.category_id} />
      <MoneyField label="Monthly Payment (Rp)" value={payment} onChange={clear('monthly_payment_amount', setPayment)} error={errors.monthly_payment_amount} />
      <AccountSelect label="Default Account" accounts={accounts} value={accountId} onChange={clear('account_id', setAccountId)} error={errors.account_id} />
      <MoneyField label="Monthly Due Date" value={day} onChange={clear('payment_day', setDay)} error={errors.payment_day} hint="Day of the month, 1 to 31." whole />
      <MoneyField label="Total Terms (months)" value={total} onChange={clear('total_terms', setTotal)} error={errors.total_terms} whole />
      <MoneyField
        label="Terms Already Paid"
        value={offset}
        onChange={clear('terms_paid_offset', setOffset)}
        error={errors.terms_paid_offset}
        hint="Paid before you added it here. Optional."
        whole
      />
      <OptionSelect
        label="First Tracked Payment Starts"
        noun="month"
        options={months}
        value={month}
        onChange={setPicked}
        hint="The first month still unpaid when you added this loan. Payments you make here count from this month."
      />
      <SelectBox
        label="Loan Started at"
        text={longDate(startedAt) || 'Filled in automatically'}
        hint="The first payment date. To change it, change Monthly Due Date, Terms Already Paid or First Tracked Payment Starts."
        disabled
        onPress={() => {}}
      />
      <MoneyField
        label="Interest rate (% a year)"
        value={rate}
        onChange={clear('interest_rate', setRate)}
        error={errors.interest_rate}
        hint="Optional. Only kept for reference."
      />
      {item ? (
        <DeleteLink
          label="Delete Loan"
          title={`Delete ${item.name}?`}
          message="Past payments stay in the history. This cannot be undone."
          fallback="Could not delete the loan. Please try again."
          onDelete={() => deleteLoan(item.id)}
          onDone={goBack}
        />
      ) : null}
    </Screen>
  );
}
