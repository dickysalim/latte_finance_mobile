import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { createTransaction, createTransfer, listAccounts, listCategories, type Account, type CategoryGroup } from '@/api';
import { BackButton } from '@/components/back-button';
import { Button } from '@/components/button';
import { ChoicePills } from '@/components/choice-pills';
import { AccountRoute, type End } from '@/components/form/account-route';
import { AccountLine, CategoryLine } from '@/components/form/choose';
import { DateLine } from '@/components/form/date-line';
import { CheckLine, LineCard, NumberLine, TypedLine } from '@/components/form/lines';
import { AccountPanel, findCategory } from '@/components/form/pickers';
import { LimitWarning } from '@/components/limit-warning';
import { LoadGate } from '@/components/load-gate';
import { CalculatorPanel, shownNumber } from '@/components/money-field';
import { Notice } from '@/components/notice';
import { PanelHeader } from '@/components/panel-header';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { accountFigure } from '@/lib/accountFigure';
import { spendWarning } from '@/lib/cardLimit';
import { householdToday } from '@/lib/dates';
import { useSubmit } from '@/lib/useSubmit';
import { spacing } from '@/theme';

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
  const [receipt, setReceipt] = useState('');
  const [flagged, setFlagged] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [term, setTerm] = useState('');
  const [picking, setPicking] = useState<'account' | 'to' | null>(null);
  const { errors, notice, busy, submit, clear } = useSubmit('Could not save. Please try again.');

  const transfer = type === 'transfer';
  const expense = type === 'expense';
  const account = accounts.find((a) => a.id === accountId);
  const to = accounts.find((a) => a.id === toId);
  const installments = expense && account?.type === 'credit_card';
  // Spending or moving money out of a card may take it over its limit, which warns and does not stop.
  const warning = type === 'income' ? null : spendWarning(account, Number(amount));
  const typeGroups = groups.filter((g) => g.type === type);
  // A category only counts while it fits the type picked.
  const category = transfer ? null : findCategory(typeGroups, categoryId);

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
          category_id: categoryId!,
          account_id: accountId!,
          installment_term: installments ? Number(term || 0) : 0,
          flagged,
          exclude_from_pnl: hidden,
          ...(expense && receipt.trim() && { receipt_id: receipt.trim() }),
        });
      },
    );

  const amountLine = (
    <CalculatorPanel key="amount" value={amount} onChange={clear('amount', setAmount)}>
      {({ show }) => <NumberLine label="Amount (Rp)" empty={amount === ''} shown={shownNumber(amount)} error={errors.amount} onPress={show} />}
    </CalculatorPanel>
  );
  const nameLine = <TypedLine key="name" label="Name" value={name} onChangeText={clear('name', setName)} error={errors.name} maxLength={100} autoCapitalize="sentences" />;
  const dateLine = <DateLine key="date" value={date} onChange={clear('date', setDate)} error={errors.date} />;
  const descriptionLine = (
    <TypedLine key="description" label="Description" value={description} onChangeText={clear('description', setDescription)} error={errors.description} maxLength={500} placeholder="Optional" paragraphs height={96} />
  );
  const end = (a: Account | undefined, error: string | undefined, open: () => void): End => ({ name: a?.name, icon: a?.icon, figure: a && accountFigure(a), error, onPress: open });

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
      <View style={styles.form}>
        <ChoicePills options={TYPES} value={type} onChange={setType} />
        {transfer ? (
          <>
            <AccountRoute
              from={end(account, errors.account_id, () => setPicking('account'))}
              to={end(to, errors.to_account_id, () => setPicking('to'))}
              onSwap={() => {
                clear('account_id', setAccountId)(toId);
                clear('to_account_id', setToId)(accountId);
              }}
            />
            <LineCard>
              {amountLine}
              {nameLine}
              {dateLine}
              {descriptionLine}
            </LineCard>
          </>
        ) : (
          <>
            <LineCard>
              {amountLine}
              {nameLine}
              <CategoryLine key="category" label="Category" groups={typeGroups} value={categoryId} onChange={clear('category_id', setCategoryId)} error={errors.category_id} />
              <AccountLine key="account" label="Account" accounts={accounts} value={accountId} onChange={clear('account_id', setAccountId)} error={errors.account_id} />
              {dateLine}
              {descriptionLine}
              {expense ? (
                <TypedLine key="receipt" label="Receipt ID" value={receipt} onChangeText={clear('receipt_id', setReceipt)} error={errors.receipt_id} maxLength={100} placeholder="Optional" autoCapitalize="none" autoCorrect={false} />
              ) : null}
            </LineCard>
            {expense ? (
              <ThemedText variant="caption" style={styles.hint}>
                Transactions with the same ID are one receipt.
              </ThemedText>
            ) : null}
            <LineCard>
              <CheckLine key="hidden" label="Hide from calculations" checked={hidden} onToggle={() => setHidden((h) => !h)} />
              <CheckLine key="flag" label="Flag it" checked={flagged} onToggle={() => setFlagged((f) => !f)} />
            </LineCard>
            {/* Last in the form, so nothing moves when it comes or goes. */}
            {installments ? (
              <>
                <LineCard>
                  <CalculatorPanel key="term" value={term} onChange={clear('installment_term', setTerm)} whole>
                    {({ show }) => <NumberLine label="Installments (months)" empty={term === ''} shown={shownNumber(term)} error={errors.installment_term} onPress={show} />}
                  </CalculatorPanel>
                </LineCard>
                <ThemedText variant="caption" style={styles.hint}>
                  Optional. 0 for paid in full.
                </ThemedText>
              </>
            ) : null}
          </>
        )}
      </View>
      <AccountPanel
        open={picking === 'account' || picking === 'to'}
        accounts={accounts}
        value={picking === 'to' ? toId : accountId}
        onPick={picking === 'to' ? clear('to_account_id', setToId) : clear('account_id', setAccountId)}
        onClose={() => setPicking(null)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  form: { gap: 12 },
  hint: { marginTop: -6, marginHorizontal: spacing.md },
});
