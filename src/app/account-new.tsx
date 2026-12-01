import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { createAccount, type AccountType, type NewAccount } from '@/api';
import { AccountFields } from '@/components/account-fields';
import { BackButton } from '@/components/back-button';
import { Button } from '@/components/button';
import { ChoicePills } from '@/components/choice-pills';
import { IconPicker } from '@/components/icon-picker';
import { MoneyField } from '@/components/money-field';
import { Notice } from '@/components/notice';
import { Screen } from '@/components/screen';
import { TextField } from '@/components/text-field';
import { PanelHeader } from '@/components/panel-header';
import { DEFAULT_ICON, type AccountIconKey } from '@/lib/accountIcons';
import { toFormProblem } from '@/lib/errors';
import { accountProblems, type AccountField } from '@/lib/accountForm';
import { useFields } from '@/lib/useFields';
import { useGoBack } from '@/lib/useGoBack';

const TYPES: { value: AccountType; label: string }[] = [
  { value: 'bank_account', label: 'Balance' },
  { value: 'credit_card', label: 'Credit Card' },
  { value: 'saving_account', label: 'Saving' },
];

const toNumber = (text: string) => (text === '' ? undefined : Number(text));

/** Add Account (stories 14-16): name and type, the facts that belong to the type, and an optional opening balance. */
export default function NewAccountScreen() {
  const goBack = useGoBack();
  const params = useLocalSearchParams<{ type?: string }>();
  const [type, setType] = useState<AccountType>(TYPES.find((t) => t.value === params.type)?.value ?? 'bank_account');
  // Until the user picks one, the icon follows the account type.
  const [icon, setIcon] = useState<AccountIconKey | null>(null);
  const { values, errors, setErrors, set } = useFields<AccountField>({ name: '', target_saving: '', credit_limit: '', bill_day: '', opening_balance: '' });
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit() {
    const name = values.name.trim();
    const found = accountProblems(type, values);
    setErrors(found);
    setNotice(null);
    if (Object.keys(found).length > 0) return;

    const input: NewAccount = { name, type };
    if (icon) input.icon = icon;
    if (type === 'saving_account') input.target_saving = toNumber(values.target_saving) ?? 0;
    if (type === 'credit_card') {
      input.credit_limit = Number(values.credit_limit);
      input.bill_day = toNumber(values.bill_day) ?? 0;
    }
    if (values.opening_balance !== '') input.opening_balance = Number(values.opening_balance);

    setBusy(true);
    try {
      await createAccount(input);
      goBack();
    } catch (error) {
      const p = toFormProblem(error);
      if (p.code === 'account_name_taken') setErrors({ name: p.message });
      else if (Object.keys(p.fields).length > 0) setErrors(p.fields);
      else setNotice(p.message ?? 'Could not add the account. Please try again.');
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
          <Button title="Add Account" loading={busy} onPress={() => void onSubmit()} />
        </>
      }
    >
      <PanelHeader title="Add Account" left={<BackButton />} />

      <IconPicker value={icon ?? DEFAULT_ICON[type]} onChange={setIcon} />
      <TextField label="Account Name" value={values.name} onChangeText={set('name')} error={errors.name} maxLength={60} autoCapitalize="words" />
      <ChoicePills
        label="Account Type"
        options={TYPES}
        value={type}
        equal
        onChange={(next) => {
          // A balance and a card's spent amount are not the same figure, so it starts empty again.
          if ((next === 'credit_card') !== (type === 'credit_card')) set('opening_balance')('');
          setType(next);
        }}
      />

      <AccountFields type={type} values={values} errors={errors} set={set} />

      {/* For a card this is what was already spent; the worker counts it against the limit. */}
      <MoneyField
        label={type === 'credit_card' ? 'Initial Amount Spent (Rp)' : 'Initial Balance (Rp)'}
        value={values.opening_balance}
        onChange={set('opening_balance')}
        error={errors.opening_balance}
        hint={type === 'credit_card' ? 'Already spent on this card. Optional.' : 'Money already in this account. Optional.'}
      />

    </Screen>
  );
}
