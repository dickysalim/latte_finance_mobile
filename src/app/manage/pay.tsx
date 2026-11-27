import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { listAccounts, listCardBills, listLoans, listRecurring, payCardBill, payLoan, payRecurring, type Account } from '@/api';
import { BackButton } from '@/components/back-button';
import { Button } from '@/components/button';
import { DateField } from '@/components/date-field';
import { AccountSelect } from '@/components/entity-selects';
import { LoadGate } from '@/components/load-gate';
import { MoneyField } from '@/components/money-field';
import { Notice } from '@/components/notice';
import { PanelHeader } from '@/components/panel-header';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { longDate } from '@/lib/calendar';
import { householdToday } from '@/lib/dates';
import { formatRupiah } from '@/lib/money';
import { useSubmit } from '@/lib/useSubmit';

type Data = {
  title: string;
  name: string;
  note: string;
  amount: number;
  today: string;
  /** Only a card bill asks which account pays it. */
  from?: Account[];
  pay: (input: { amount: number; date: string; from_account_id: string }) => Promise<void>;
};

async function load(kind: string | undefined, id: string | undefined): Promise<Data> {
  const today = await householdToday();
  if (kind === 'recurring') {
    const item = (await listRecurring()).find((r) => r.id === id);
    if (item) {
      const income = item.kind === 'income';
      return {
        title: income ? 'Receive' : 'Pay',
        name: item.name,
        note: `${income ? 'Into' : 'From'} ${item.account_name}`,
        amount: item.amount,
        today,
        pay: ({ amount, date }) => payRecurring(item.id, { amount, date }),
      };
    }
  }
  if (kind === 'loan') {
    const item = (await listLoans()).find((l) => l.id === id);
    if (item) {
      return {
        title: 'Pay Loan',
        name: item.name,
        note: `Term ${item.terms_paid + 1} of ${item.total_terms}, from ${item.account_name}`,
        amount: item.monthly_payment_amount,
        today,
        pay: ({ amount, date }) => payLoan(item.id, { amount, date }),
      };
    }
  }
  if (kind === 'bill') {
    const [bills, accounts] = await Promise.all([listCardBills(), listAccounts()]);
    const item = bills.find((b) => b.id === id);
    if (item) {
      return {
        title: 'Pay Bill',
        name: item.account_name,
        note: `Statement ${longDate(item.date)}, remaining ${formatRupiah(item.remaining)}`,
        amount: item.remaining,
        today,
        from: accounts.filter((a) => a.id !== item.account_id && a.type !== 'credit_card'),
        pay: (input) => payCardBill(item.id, input),
      };
    }
  }
  throw new Error('not found');
}

/** Pays a recurring bill, a loan term or a card bill, or receives a recurring income. */
export default function PayScreen() {
  const { kind, id } = useLocalSearchParams<{ kind?: string; id?: string }>();
  return (
    <LoadGate title="Pay" load={() => load(kind, id)} problem="Could not load this page. Please try again.">
      {(data) => <Form {...data} />}
    </LoadGate>
  );
}

function Form({ title, name, note, amount: due, today, from, pay }: Data) {
  const [amount, setAmount] = useState(due ? String(due) : '');
  const [date, setDate] = useState(today);
  const [fromId, setFromId] = useState<string | null>(null);
  const { errors, notice, busy, submit, clear } = useSubmit('Could not record the payment. Please try again.', { over_remaining: 'amount' });

  const save = () =>
    submit(
      {
        amount: Number(amount) > 0 ? undefined : 'Enter the amount',
        from_account_id: from && !fromId ? 'Choose an account' : undefined,
      },
      () => pay({ amount: Number(amount), date, from_account_id: fromId ?? '' }),
    );

  return (
    <Screen
      align="top"
      footer={
        <>
          {notice ? <Notice tone="error">{notice}</Notice> : null}
          <Button title="Confirm" loading={busy} onPress={() => void save()} />
        </>
      }
    >
      <PanelHeader title={title} left={<BackButton />} />
      <ThemedText variant="headline">{name}</ThemedText>
      <ThemedText variant="caption">{note}</ThemedText>
      <MoneyField label="Amount (Rp)" value={amount} onChange={clear('amount', setAmount)} error={errors.amount} />
      {from ? <AccountSelect accounts={from} label="Pay from" value={fromId} onChange={clear('from_account_id', setFromId)} error={errors.from_account_id} /> : null}
      <DateField label="Date" value={date} onChange={clear('date', setDate)} error={errors.date} />
    </Screen>
  );
}
