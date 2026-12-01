import { useLocalSearchParams, type Href } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet } from 'react-native';

import { deleteAccount, listAccounts, onAccountsChanged, updateAccount, type Account, type AccountUpdate } from '@/api';
import { AccountFields } from '@/components/account-fields';
import { BackButton } from '@/components/back-button';
import { BalanceBlock } from '@/components/balance-block';
import { Button } from '@/components/button';
import { DeleteLink } from '@/components/delete-link';
import { IconPicker } from '@/components/icon-picker';
import { Notice } from '@/components/notice';
import { PanelHeader } from '@/components/panel-header';
import { Screen } from '@/components/screen';
import { TextField } from '@/components/text-field';
import { accountProblems, type AccountField } from '@/lib/accountForm';
import type { AccountIconKey } from '@/lib/accountIcons';
import { useFields } from '@/lib/useFields';
import { toFormProblem } from '@/lib/errors';
import { palette, spacing } from '@/theme';
import { useGoBack } from '@/lib/useGoBack';
import { useRouter } from '@/lib/useRouter';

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

type Field = Exclude<AccountField, 'opening_balance'>;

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
  const { values, errors, setErrors, set } = useFields<Field>(initial);
  const [icon, setIcon] = useState<AccountIconKey>(account.icon);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function save() {
    const name = values.name.trim();
    const found = accountProblems(type, values);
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
      <AccountFields type={type} values={values} errors={errors} set={set} />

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
      <DeleteLink
        label="Delete Account"
        title={`Delete ${account.name}?`}
        message="It leaves your accounts. What was recorded on it stays in the history. This cannot be undone."
        fallback="Could not delete the account. Please try again."
        onDelete={() => deleteAccount(account.id)}
        onDone={goBack}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  adjust: { marginTop: spacing.md },
});
