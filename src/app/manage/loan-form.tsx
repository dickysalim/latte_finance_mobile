import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { createLoan, deleteLoan, listAccounts, listCategories, listLoans, updateLoan, type Account, type CategoryGroup, type Loan } from '@/api';
import { BackButton } from '@/components/back-button';
import { Button } from '@/components/button';
import { DateField } from '@/components/date-field';
import { DeleteLink } from '@/components/delete-link';
import { AccountSelect, CategorySelect } from '@/components/entity-selects';
import { LoadGate } from '@/components/load-gate';
import { MoneyField } from '@/components/money-field';
import { Notice } from '@/components/notice';
import { PanelHeader } from '@/components/panel-header';
import { Screen } from '@/components/screen';
import { TextField } from '@/components/text-field';
import { digits } from '@/lib/dates';
import { useGoBack } from '@/lib/useGoBack';
import { useSubmit } from '@/lib/useSubmit';

type Data = { accounts: Account[]; groups: CategoryGroup[]; item?: Loan };

/** Add or edit a loan. */
export default function LoanFormScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const load = async (): Promise<Data> => {
    const [accounts, groups, items] = await Promise.all([listAccounts(), listCategories(), id ? listLoans() : []]);
    const item = items.find((l) => l.id === id);
    if (id && !item) throw new Error('not found');
    return { accounts, groups, item };
  };
  return (
    <LoadGate title={id ? 'Edit Loan' : 'Add Loan'} load={load} problem="Could not load this page. Please try again.">
      {(data) => <Form {...data} />}
    </LoadGate>
  );
}

/** Digits and one decimal point, from either a comma or a point. */
const rateText = (text: string) => text.replace(',', '.').replace(/[^\d.]/g, '').replace(/(\..*)\./g, '$1');

function Form({ accounts, groups, item }: Data) {
  const goBack = useGoBack();
  const [name, setName] = useState(item?.name ?? '');
  const [categoryId, setCategoryId] = useState(item?.category_id ?? null);
  const [accountId, setAccountId] = useState(item?.account_id ?? null);
  const [payment, setPayment] = useState(item ? String(item.monthly_payment_amount) : '');
  const [total, setTotal] = useState(item ? String(item.total_terms) : '');
  const [offset, setOffset] = useState(item?.terms_paid_offset ? String(item.terms_paid_offset) : '');
  const [rate, setRate] = useState(item?.interest_rate ? String(item.interest_rate) : '');
  const [start, setStart] = useState(item?.start_date ?? '');
  const { errors, notice, busy, submit, clear } = useSubmit('Could not save the loan. Please try again.', { loan_name_taken: 'name', loan_terms: 'total_terms' });

  const save = () =>
    submit(
      {
        name: name.trim() ? undefined : 'Enter a name',
        monthly_payment_amount: Number(payment) > 0 ? undefined : 'Enter the monthly payment',
        category_id: categoryId ? undefined : 'Choose a category',
        account_id: accountId ? undefined : 'Choose an account',
        total_terms: Number(total) > 0 ? undefined : 'Enter the number of months',
        terms_paid_offset: Number(offset || 0) > Number(total) ? 'Cannot be more than the total terms' : undefined,
        start_date: start ? undefined : 'Choose the first payment date',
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
          start_date: start,
        };
        await (item ? updateLoan(item.id, input) : createLoan(input));
      },
    );

  return (
    <Screen
      align="top"
      footer={
        <>
          {notice ? <Notice tone="error">{notice}</Notice> : null}
          <Button title={item ? 'Save' : 'Add Loan'} loading={busy} onPress={() => void save()} />
        </>
      }
    >
      <PanelHeader title={item ? 'Edit Loan' : 'Add Loan'} left={<BackButton />} />
      <TextField label="Loan Name" value={name} onChangeText={clear('name', setName)} error={errors.name} maxLength={100} counter autoCapitalize="words" />
      <MoneyField label="Monthly payment (Rp)" value={payment} onChange={clear('monthly_payment_amount', setPayment)} error={errors.monthly_payment_amount} />
      <CategorySelect groups={groups} type="expense" value={categoryId} onChange={clear('category_id', setCategoryId)} error={errors.category_id} />
      <AccountSelect accounts={accounts} label="Paid from" value={accountId} onChange={clear('account_id', setAccountId)} error={errors.account_id} />
      <DateField label="First payment date" value={start} onChange={clear('start_date', setStart)} error={errors.start_date} future />
      <TextField
        label="Total terms (months)"
        value={total}
        onChangeText={clear('total_terms', (t: string) => setTotal(digits(t)))}
        error={errors.total_terms}
        keyboardType="number-pad"
        maxLength={4}
      />
      <TextField
        label="Terms already paid"
        value={offset}
        onChangeText={clear('terms_paid_offset', (t: string) => setOffset(digits(t)))}
        error={errors.terms_paid_offset}
        hint="Paid before you added it here. Optional."
        keyboardType="number-pad"
        maxLength={4}
      />
      <TextField
        label="Interest rate (% a year)"
        value={rate}
        onChangeText={clear('interest_rate', (t: string) => setRate(rateText(t)))}
        error={errors.interest_rate}
        hint="Optional. Only kept for reference."
        keyboardType="decimal-pad"
        maxLength={6}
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
