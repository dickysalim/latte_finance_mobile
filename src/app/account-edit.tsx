import { useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet } from 'react-native';

import { deleteAccount, listAccounts, onAccountsChanged, updateAccount, type Account, type AccountUpdate } from '@/api';
import { BackButton } from '@/components/back-button';
import { BalanceBlock } from '@/components/balance-block';
import { Button } from '@/components/button';
import { IconPicker } from '@/components/icon-picker';
import { MoneyField } from '@/components/money-field';
import { Notice } from '@/components/notice';
import { PanelHeader } from '@/components/panel-header';
import { Screen } from '@/components/screen';
import { Sheet } from '@/components/sheet';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import type { AccountIconKey } from '@/lib/accountIcons';
import { toFormProblem } from '@/lib/errors';
import { palette, spacing } from '@/theme';
import { useGoBack } from '@/lib/useGoBack';

/** Edit Account (stories 17 and 36): name, icon and the facts of the type, and deleting. The balance is changed on its own page. */
export default function EditAccountScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const [account, setAccount] = useState<Account | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  // Reads again after an adjustment, so the balance shown here is the new one.
  const [attempt, setAttempt] = useState(0);
  useEffect(() => onAccountsChanged(() => setAttempt((n) => n + 1)), []);

  useEffect(() => {
    let alive = true;
    listAccounts()
      .then((list) => {
        if (!alive) return;
        const found = list.find((a) => a.id === id);
        if (found) setAccount(found);
        else setProblem('Account not found');
      })
      .catch(() => alive && setProblem('Could not load the account. Please try again.'));
    return () => {
      alive = false;
    };
  }, [id, attempt]);

  // The form mounts only once the account is here, so its fields start from the saved values.
  if (account) return <EditForm account={account} />;
  return (
    <Screen align="top">
      <PanelHeader title="Edit Account" left={<BackButton />} />
      {problem ? <Notice tone="error">{problem}</Notice> : <ActivityIndicator color={palette.brand} />}
    </Screen>
  );
}

type Field = 'name' | 'target_saving' | 'credit_limit' | 'bill_day';

const digits = (text: string) => text.replace(/\D/g, '');

function EditForm({ account }: { account: Account }) {
  const goBack = useGoBack();
  const router = useRouter();
  const { type } = account;
  const card = type === 'credit_card';
  // A card shows what is owed; the saved balance of a card is the negative of that.
  const shown = card ? Math.max(0, -account.balance) : account.balance;
  const [initial] = useState<Record<Field, string>>(() => ({
    name: account.name,
    target_saving: account.target_saving ? String(account.target_saving) : '',
    credit_limit: String(account.credit_limit ?? ''),
    bill_day: account.bill_day ? String(account.bill_day) : '',
  }));
  const [values, setValues] = useState(initial);
  const [icon, setIcon] = useState<AccountIconKey>(account.icon);
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const set = (field: Field, filter: (t: string) => string = (t) => t) => (text: string) => {
    setValues((v) => ({ ...v, [field]: filter(text) }));
    setErrors((e) => ({ ...e, [field]: undefined }));
  };

  async function save() {
    const name = values.name.trim();
    const found: Partial<Record<Field, string>> = {};
    if (name.length < 1 || name.length > 60) found.name = 'Name must be 1 to 60 characters';
    if (card) {
      if (!(Number(values.credit_limit) > 0)) found.credit_limit = 'Enter the card limit';
      if (Number(values.bill_day) > 31) found.bill_day = 'Bill day is 1 to 31, or leave empty if unknown';
    }
    setErrors(found);
    setNotice(null);
    if (Object.keys(found).length > 0) return;

    const changes: AccountUpdate = {};
    if (name !== account.name) changes.name = name;
    if (icon !== account.icon) changes.icon = icon;
    if (type === 'saving_account' && values.target_saving !== initial.target_saving) changes.target_saving = Number(values.target_saving);
    if (card && values.credit_limit !== initial.credit_limit) changes.credit_limit = Number(values.credit_limit);
    if (card && values.bill_day !== initial.bill_day) changes.bill_day = Number(values.bill_day);

    setBusy(true);
    try {
      if (Object.keys(changes).length > 0) await updateAccount(account.id, changes);
      goBack();
    } catch (error) {
      const p = toFormProblem(error);
      if (p.code === 'account_name_taken') setErrors({ name: p.message });
      else if (Object.keys(p.fields).length > 0) setErrors(p.fields);
      else setNotice(p.message ?? 'Could not save the account. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    setDeleteError(null);
    setDeleting(true);
    try {
      await deleteAccount(account.id);
      setConfirming(false);
      goBack();
    } catch (error) {
      setDeleteError(toFormProblem(error).message ?? 'Could not delete the account. Please try again.');
      setDeleting(false);
    }
  }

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
      <PanelHeader title="Edit Account" left={<BackButton />} />
      <IconPicker value={icon} onChange={setIcon} />
      <TextField label="Account Name" value={values.name} onChangeText={set('name')} error={errors.name} maxLength={60} autoCapitalize="words" />
      {card ? (
        <>
          <MoneyField label="Credit limit (Rp)" value={values.credit_limit} onChange={set('credit_limit')} error={errors.credit_limit} />
          <TextField
            label="Bill day"
            value={values.bill_day}
            onChangeText={set('bill_day', digits)}
            error={errors.bill_day}
            hint="1 to 31. Empty if unknown."
            keyboardType="number-pad"
            maxLength={2}
          />
        </>
      ) : null}

      {type === 'saving_account' ? (
        <MoneyField
          label="Saving target (Rp)"
          value={values.target_saving}
          onChange={set('target_saving')}
          error={errors.target_saving}
          hint="Leave empty for no target."
        />
      ) : null}

      {/* Last on the page: every field you can change comes first. */}
      <BalanceBlock card={card} amount={shown}>
        <Button
          title="Adjust Balance"
          variant="secondary"
          small
          onPress={() => router.push(`/account-adjust?id=${account.id}` as Href)}
          style={styles.adjust}
        />
      </BalanceBlock>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Delete Account"
        onPress={() => {
          setDeleteError(null);
          setConfirming(true);
        }}
        hitSlop={8}
        style={styles.delete}
      >
        <ThemedText variant="caption" style={styles.deleteText}>
          Delete Account
        </ThemedText>
      </Pressable>
      {confirming ? (
        <Sheet title={`Delete ${account.name}?`} onClose={() => setConfirming(false)}>
          <ThemedText>It leaves your accounts. What was recorded on it stays in the history. This cannot be undone.</ThemedText>
          {/* Always there, blank until something goes wrong, so the buttons never move. Two lines for the longest message. */}
          <ThemedText variant="error" accessibilityRole={deleteError ? 'alert' : undefined} style={styles.deleteProblem}>
            {deleteError ?? ' '}
          </ThemedText>
          <Button title="Delete" loading={deleting} onPress={() => void remove()} />
          <Button title="Cancel" variant="ghost" onPress={() => setConfirming(false)} />
        </Sheet>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  adjust: { marginTop: spacing.md },
  delete: { alignSelf: 'center' },
  deleteText: { textDecorationLine: 'underline' },
  deleteProblem: { minHeight: 40 },
});
