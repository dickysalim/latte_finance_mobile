import { useLocalSearchParams, type Href } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { deleteTransaction, listAccounts, listCategories, getTransaction, updateTransaction, type Account, type CategoryGroup, type Transaction, type TransactionChange } from '@/api';
import { BackButton } from '@/components/back-button';
import { Button } from '@/components/button';
import { Checkbox } from '@/components/checkbox';
import { DateField } from '@/components/date-field';
import { DeleteLink } from '@/components/delete-link';
import { AccountSelect, CategorySelect } from '@/components/entity-selects';
import { GroupSelect } from '@/components/group-select';
import { LoadGate } from '@/components/load-gate';
import { MoneyField } from '@/components/money-field';
import { Notice } from '@/components/notice';
import { PanelHeader } from '@/components/panel-header';
import { Screen } from '@/components/screen';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import { TypePill } from '@/components/type-pill';
import { useSubmit } from '@/lib/useSubmit';
import { useRouter } from '@/lib/useRouter';

type Data = { item: Transaction; accounts: Account[]; groups: CategoryGroup[] };

/** Changing one transaction (story 26). The type never changes. */
export default function EditTransactionScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const load = async (): Promise<Data> => {
    const [accounts, groups, item] = await Promise.all([listAccounts(), listCategories(), getTransaction(id!)]);
    if (!item) throw new Error('not found');
    return { item, accounts, groups };
  };
  return (
    <LoadGate title="Edit Transaction" load={load} problem="Could not load this transaction. Please try again.">
      {(data) => <Form {...data} />}
    </LoadGate>
  );
}

function Form({ item, accounts, groups }: Data) {
  const [amount, setAmount] = useState(String(item.amount));
  const [name, setName] = useState(item.name);
  const [categoryId, setCategoryId] = useState(item.category_id);
  const [groupId, setGroupId] = useState(item.group_id);
  const [accountId, setAccountId] = useState(item.account_id);
  const [date, setDate] = useState(item.date);
  const [description, setDescription] = useState(item.description);
  const [flagged, setFlagged] = useState(item.flagged);
  const [hidden, setHidden] = useState(item.exclude_from_pnl);
  const [term, setTerm] = useState(item.installment_term ? String(item.installment_term) : '');
  const oldReceipt = item.receipt_id === '-' ? '' : item.receipt_id;
  const [vendor, setVendor] = useState(item.vendor_name);
  const [receipt, setReceipt] = useState(oldReceipt);
  const router = useRouter();
  const { errors, notice, busy, submit, clear } = useSubmit('Could not save. Please try again.');

  const kind = item.type === 'expense' || item.type === 'income' ? item.type : null;
  const transfer = item.type === 'transfer_out' || item.type === 'transfer_in';
  const installments = item.type === 'expense' && accounts.find((a) => a.id === accountId)?.type === 'credit_card';

  // Another group has other categories: pick one again.
  const pickGroup = (next: string) => {
    if (next === groupId) return;
    setGroupId(next);
    setCategoryId(next === item.group_id ? item.category_id : null);
  };

  const save = () =>
    submit(
      {
        amount: Number(amount) > 0 ? undefined : 'Enter the amount',
        name: name.trim() ? undefined : 'Enter a name',
        category_id: kind && !categoryId ? 'Choose a category' : undefined,
        account_id: transfer && accountId === item.other_account_id ? 'Choose two different accounts' : undefined,
      },
      async () => {
        const months = installments ? Number(term || 0) : 0;
        // Only what changed is sent, so a deleted account or category it still has is left alone.
        const change: TransactionChange = {
          ...(Number(amount) !== item.amount && { amount: Number(amount) }),
          ...(name.trim() !== item.name && { name: name.trim() }),
          ...(description.trim() !== item.description && { description: description.trim() }),
          ...(date !== item.date && { date }),
          ...(categoryId !== item.category_id && { category_id: categoryId! }),
          ...(accountId !== item.account_id && { account_id: accountId }),
          ...(flagged !== item.flagged && { flagged }),
          ...(hidden !== item.exclude_from_pnl && { exclude_from_pnl: hidden }),
          ...(months !== item.installment_term && { installment_term: months }),
          ...(kind && vendor.trim() !== item.vendor_name && { vendor_name: vendor.trim() }),
          ...(item.type === 'expense' && receipt.trim() !== oldReceipt && { receipt_id: receipt.trim() }),
        };
        if (Object.keys(change).length) await updateTransaction(item.id, change);
      },
    );

  return (
    <Screen
      align="top"
      footer={
        <>
          {notice ? <Notice tone="error">{notice}</Notice> : null}
          <Button title="Save" loading={busy} onPress={() => void save()} />
        </>
      }
    >
      <PanelHeader title="Edit Transaction" left={<BackButton />} />
      {/* The type never changes: shown, not picked. */}
      <View style={styles.type}>
        <TypePill type={item.type} />
      </View>
      <DateField label="Date" value={date} onChange={clear('date', setDate)} error={errors.date} />
      <TextField label="Name" value={name} onChangeText={clear('name', setName)} error={errors.name} maxLength={100} counter autoCapitalize="sentences" />
      <TextField label="Description (optional)" value={description} onChangeText={setDescription} error={errors.description} maxLength={500} counter multiline />
      <MoneyField label="Amount (Rp)" value={amount} onChange={clear('amount', setAmount)} error={errors.amount} />
      {kind ? (
        <>
          <GroupSelect groups={groups.filter((g) => g.type === kind)} value={groupId} onChange={pickGroup} />
          <CategorySelect groups={groups.filter((g) => g.id === groupId)} type={kind} value={categoryId} onChange={clear('category_id', setCategoryId)} error={errors.category_id} />
        </>
      ) : null}
      <AccountSelect label={transfer ? 'From Account' : 'Account'} accounts={accounts} value={accountId} onChange={clear('account_id', setAccountId)} error={errors.account_id} />
      {/* Only the account of this side can change. */}
      {transfer ? <ThemedText variant="caption">{`To ${item.other_account_name}`}</ThemedText> : null}
      {transfer ? null : (
        <>
          <Checkbox label="Flag it" checked={flagged} onToggle={() => setFlagged((f) => !f)} />
          <Checkbox label="Hide from calculations" checked={hidden} onToggle={() => setHidden((h) => !h)} />
        </>
      )}
      {/* Rarely changed, so low in the form. */}
      {item.type === 'expense' ? (
        <TextField label="Receipt ID (optional)" value={receipt} onChangeText={setReceipt} error={errors.receipt_id} maxLength={100} hint="Transactions with the same ID are one receipt." autoCapitalize="none" autoCorrect={false} />
      ) : null}
      {kind ? <TextField label="Vendor (optional)" value={vendor} onChangeText={setVendor} error={errors.vendor_name} maxLength={100} counter autoCapitalize="words" /> : null}
      {/* Last in the form, so nothing moves when it comes or goes. */}
      {installments ? (
        <MoneyField label="Installments (months)" value={term} onChange={clear('installment_term', setTerm)} error={errors.installment_term} hint="Optional. 0 for paid in full." whole />
      ) : null}
      <DeleteLink
        label="Delete Transaction"
        title={`Delete ${item.name}?`}
        message={transfer ? 'Both sides of the transfer go, and the balances move back. This cannot be undone.' : 'It leaves the history, and the balance moves back. This cannot be undone.'}
        fallback="Could not delete the transaction. Please try again."
        onDelete={() => deleteTransaction(item.id)}
        // Past the details too: there is nothing left to show there.
        onDone={() => (router.canDismiss() ? router.dismiss(2) : router.replace('/' as Href))}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  type: { alignItems: 'center' },
});
