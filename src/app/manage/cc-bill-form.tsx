import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { createCardBill, deleteCardBill, listAccounts, listCardBills, updateCardBill, type Account, type CardBill } from '@/api';
import { BackButton } from '@/components/back-button';
import { Button } from '@/components/button';
import { DateField } from '@/components/date-field';
import { DeleteLink } from '@/components/delete-link';
import { accountOptions } from '@/components/entity-selects';
import { LoadGate } from '@/components/load-gate';
import { MoneyField } from '@/components/money-field';
import { Notice } from '@/components/notice';
import { OptionSelect } from '@/components/option-select';
import { PanelHeader } from '@/components/panel-header';
import { Screen } from '@/components/screen';
import { householdToday } from '@/lib/dates';
import { useGoBack } from '@/lib/useGoBack';
import { useSubmit } from '@/lib/useSubmit';

type Data = { cards: Account[]; today: string; item?: CardBill };

/** Add or edit a credit card statement. */
export default function CardBillFormScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const load = async (): Promise<Data> => {
    const [accounts, today, items] = await Promise.all([listAccounts(), householdToday(), id ? listCardBills() : []]);
    const item = items.find((b) => b.id === id);
    if (id && !item) throw new Error('not found');
    return { cards: accounts.filter((a) => a.type === 'credit_card'), today, item };
  };
  return (
    <LoadGate title={id ? 'Edit Bill' : 'Add Bill'} load={load} problem="Could not load this page. Please try again.">
      {(data) => <Form {...data} />}
    </LoadGate>
  );
}

function Form({ cards, today, item }: Data) {
  const goBack = useGoBack();
  const [cardId, setCardId] = useState(item?.account_id ?? (cards.length === 1 ? cards[0].id : null));
  const [date, setDate] = useState(item?.date ?? today);
  const [amount, setAmount] = useState(item ? String(item.amount) : '');
  const [minimum, setMinimum] = useState(item?.minimum_payment ? String(item.minimum_payment) : '');
  const { errors, notice, busy, submit, clear } = useSubmit('Could not save the bill. Please try again.', { bill_date_taken: 'date' });

  const save = () =>
    submit(
      {
        account_id: cardId ? undefined : 'Choose a credit card',
        amount: Number(amount) > 0 ? undefined : 'Enter the bill amount',
        minimum_payment: Number(minimum || 0) > Number(amount) ? 'Cannot be more than the amount' : undefined,
      },
      async () => {
        const input = { account_id: cardId!, date, amount: Number(amount), minimum_payment: Number(minimum || 0) };
        await (item ? updateCardBill(item.id, input) : createCardBill(input));
      },
    );

  return (
    <Screen
      align="top"
      footer={
        <>
          {notice ? <Notice tone="error">{notice}</Notice> : null}
          <Button title={item ? 'Save' : 'Add Bill'} loading={busy} onPress={() => void save()} />
        </>
      }
    >
      <PanelHeader title={item ? 'Edit Bill' : 'Add Bill'} left={<BackButton />} />
      <OptionSelect
        label="Credit card"
        noun="card"
        options={accountOptions(cards)}
        value={cardId}
        onChange={clear('account_id', setCardId)}
        error={errors.account_id}
        hint={cards.length === 0 && !item ? 'Add a credit card on the Accounts tab first.' : undefined}
        disabled={!!item}
        text={item?.account_name}
      />
      <DateField label="Statement date" value={date} onChange={clear('date', setDate)} error={errors.date} />
      <MoneyField label="Bill amount (Rp)" value={amount} onChange={clear('amount', setAmount)} error={errors.amount} />
      <MoneyField label="Minimum payment (Rp)" value={minimum} onChange={clear('minimum_payment', setMinimum)} error={errors.minimum_payment} hint="Optional." />
      {item ? (
        <DeleteLink
          label="Delete Bill"
          title="Delete this bill?"
          message="Payments already made stay in the history. This cannot be undone."
          fallback="Could not delete the bill. Please try again."
          onDelete={() => deleteCardBill(item.id)}
          onDone={goBack}
        />
      ) : null}
    </Screen>
  );
}
