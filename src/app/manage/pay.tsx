import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet } from 'react-native';

import {
  listAccounts,
  listCardBills,
  listLendBorrow,
  listLoans,
  listRecurring,
  payCardBill,
  payLendBorrow,
  payLoan,
  payRecurring,
  type Account,
} from '@/api';
import { BackButton } from '@/components/back-button';
import { Button } from '@/components/button';
import { Checkbox } from '@/components/checkbox';
import { DateField } from '@/components/date-field';
import { AccountSelect } from '@/components/entity-selects';
import { LimitWarning } from '@/components/limit-warning';
import { LoadGate } from '@/components/load-gate';
import { MoneyField } from '@/components/money-field';
import { Notice } from '@/components/notice';
import { PanelHeader } from '@/components/panel-header';
import { Screen, Stack } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { spendWarning } from '@/lib/cardLimit';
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
  /** The accounts to choose from. */
  from: { label: string; accounts: Account[]; initial: string | null; cards?: boolean };
  /** Money coming in, which never fills a card. */
  income?: boolean;
  /** Offers to count the money in profit and loss, which it is not unless asked. */
  canCount?: boolean;
  pay: (input: { amount: number; date: string; from_account_id: string; hidden: boolean }) => Promise<void>;
};

async function load(kind: string | undefined, id: string | undefined): Promise<Data> {
  const today = await householdToday();
  if (kind === 'recurring') {
    const [items, accounts] = await Promise.all([listRecurring(), listAccounts()]);
    const item = items.find((r) => r.id === id);
    if (item) {
      const income = item.kind === 'income';
      return {
        title: income ? 'Receive Recurrings' : 'Pay Recurrings',
        name: item.name,
        note: `Due ${longDate(item.due_date)}`,
        // A varying one starts from what it usually comes to, ready to be changed.
        amount: item.amount || item.average_amount || 0,
        today,
        income,
        from: { label: income ? 'Receive into' : 'Pay from', accounts, initial: item.account_id },
        pay: ({ amount, date, from_account_id }) => payRecurring(item.id, { amount, date, account_id: from_account_id }),
      };
    }
  }
  if (kind === 'loan') {
    const [loans, accounts] = await Promise.all([listLoans(), listAccounts()]);
    const item = loans.find((l) => l.id === id);
    if (item) {
      return {
        title: 'Pay Loan',
        name: item.name,
        note: `Term ${item.terms_paid + 1} of ${item.total_terms}`,
        amount: item.monthly_payment_amount,
        today,
        from: { label: 'Pay from', accounts, initial: item.account_id },
        pay: ({ amount, date, from_account_id }) => payLoan(item.id, { amount, date, account_id: from_account_id }),
      };
    }
  }
  if (kind === 'debt') {
    const [records, accounts] = await Promise.all([listLendBorrow(), listAccounts()]);
    const item = records.find((r) => r.id === id);
    if (item) {
      const lent = item.direction === 'lend';
      return {
        title: lent ? 'Receive Payment' : 'Pay Back',
        name: item.name,
        note: `${item.person_name}, remaining ${formatRupiah(item.remaining)}`,
        amount: item.remaining,
        today,
        income: lent,
        from: { label: lent ? 'Receive into' : 'Pay from', accounts, initial: item.account_id },
        canCount: true,
        pay: ({ amount, date, from_account_id, hidden }) => payLendBorrow(item.id, { amount, date, account_id: from_account_id, exclude_from_pnl: hidden }),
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
        from: {
          label: 'Pay from',
          accounts: accounts.filter((a) => a.id !== item.account_id && a.type !== 'credit_card'),
          // The account that paid this card last, else the first bank account.
          initial: item.last_paid_from ?? accounts.find((a) => a.type === 'bank_account')?.id ?? null,
          cards: false,
        },
        pay: ({ amount, date, from_account_id }) => payCardBill(item.id, { amount, date, from_account_id }),
      };
    }
  }
  throw new Error('not found');
}

/** Pays a recurring bill, a loan term, a card bill or a borrowed amount, or receives an income or money lent. */
export default function PayScreen() {
  const { kind, id } = useLocalSearchParams<{ kind?: string; id?: string }>();
  return (
    <LoadGate title="Pay" load={() => load(kind, id)} problem="Could not load this page. Please try again.">
      {(data) => <Form {...data} />}
    </LoadGate>
  );
}

function Form({ title, name, note, amount: due, today, from, income, canCount, pay }: Data) {
  const [amount, setAmount] = useState(due ? String(due) : '');
  const [date, setDate] = useState(today);
  const [fromId, setFromId] = useState<string | null>(from.initial);
  const [hidden, setHidden] = useState(true);
  const { errors, notice, busy, submit, clear } = useSubmit('Could not record the payment. Please try again.', { over_remaining: 'amount' });
  // A card may go over its limit: this warns and does not stop.
  const charged = from.accounts.find((a) => a.id === fromId);
  // A card bill moves money onto the card it pays, from an account that is never a card.
  const warning = income ? null : spendWarning(charged, Number(amount));

  const save = () =>
    submit(
      {
        amount: Number(amount) > 0 ? undefined : 'Enter the amount',
        from_account_id: fromId ? undefined : 'Choose an account',
      },
      () => pay({ amount: Number(amount), date, from_account_id: fromId ?? '', hidden }),
    );

  return (
    <Screen
      align="top"
      footer={
        <>
          {warning ? <LimitWarning {...warning} /> : null}
          {notice ? <Notice tone="error">{notice}</Notice> : null}
          <Button title="Confirm" loading={busy} onPress={() => void save()} />
        </>
      }
    >
      <PanelHeader title={title} left={<BackButton />} />
      <Stack gap="xs">
        <ThemedText variant="headline" style={styles.center}>
          {name}
        </ThemedText>
        <ThemedText variant="caption" style={styles.center}>
          {note}
        </ThemedText>
      </Stack>
      <MoneyField label="Amount (Rp)" value={amount} onChange={clear('amount', setAmount)} error={errors.amount} />
      <AccountSelect accounts={from.accounts} cards={from.cards} label={from.label} value={fromId} onChange={clear('from_account_id', setFromId)} error={errors.from_account_id} />
      <DateField label="Date" value={date} onChange={clear('date', setDate)} error={errors.date} />
      {canCount ? <Checkbox label="Hide from calculations" checked={hidden} onToggle={() => setHidden((h) => !h)} /> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { textAlign: 'center' },
});
