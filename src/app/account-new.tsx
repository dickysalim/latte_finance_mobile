import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { createAccount, type AccountType, type NewAccount } from '@/api';
import { AmountLine, factLines, IconLine, NameLine } from '@/components/accounts/lines';
import { BackButton } from '@/components/back-button';
import { Button } from '@/components/button';
import { ChoicePills } from '@/components/choice-pills';
import { LineCard } from '@/components/form/lines';
import { Notice } from '@/components/notice';
import { PanelHeader } from '@/components/panel-header';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { accountProblems, type AccountField } from '@/lib/accountForm';
import { DEFAULT_ICON, type AccountIconKey } from '@/lib/accountIcons';
import { useFields } from '@/lib/useFields';
import { useSubmit } from '@/lib/useSubmit';
import { spacing } from '@/theme';

const TYPES: { value: AccountType; label: string }[] = [
  { value: 'bank_account', label: 'Balance' },
  { value: 'credit_card', label: 'Credit Card' },
  { value: 'saving_account', label: 'Saving' },
];

const HINTS: Record<AccountType, string> = {
  bank_account: 'Initial balance: money already in this account. Optional.',
  credit_card: 'Bill day is 1 to 31, empty if unknown. Amount spent: already spent on this card, optional.',
  saving_account: 'Leave the target empty for no target. Initial balance: money already in this account, optional.',
};

const toNumber = (text: string) => (text === '' ? undefined : Number(text));

/** Add Account (stories 14-16): the type, then its lines: icon, name, the facts of the type, and an optional opening balance. */
export default function NewAccountScreen() {
  const params = useLocalSearchParams<{ type?: string }>();
  const [type, setType] = useState<AccountType>(TYPES.find((t) => t.value === params.type)?.value ?? 'bank_account');
  // Until the user picks one, the icon follows the account type.
  const [icon, setIcon] = useState<AccountIconKey | null>(null);
  const { values, set } = useFields<AccountField>({ name: '', target_saving: '', credit_limit: '', bill_day: '', opening_balance: '' });
  const { errors, notice, busy, submit, clear } = useSubmit('Could not add the account. Please try again.', { account_name_taken: 'name' });
  const edit = (field: AccountField) => clear(field, set(field));
  const facts = { type, values, errors, set: edit };
  const card = type === 'credit_card';

  const add = () =>
    submit(accountProblems(type, values), async () => {
      const input: NewAccount = { name: values.name.trim(), type };
      if (icon) input.icon = icon;
      if (type === 'saving_account') input.target_saving = toNumber(values.target_saving) ?? 0;
      if (card) {
        input.credit_limit = Number(values.credit_limit);
        input.bill_day = toNumber(values.bill_day) ?? 0;
      }
      if (values.opening_balance !== '') input.opening_balance = Number(values.opening_balance);
      await createAccount(input);
    });

  return (
    <Screen
      align="top"
      footer={
        <>
          {notice ? <Notice tone="error">{notice}</Notice> : null}
          <Button title="Add Account" loading={busy} onPress={() => void add()} />
        </>
      }
    >
      <PanelHeader title="Add Account" left={<BackButton />} />
      <View style={styles.form}>
        <ChoicePills
          options={TYPES}
          value={type}
          equal
          onChange={(next) => {
            // A balance and a card's spent amount are not the same figure, so it starts empty again.
            if ((next === 'credit_card') !== card) edit('opening_balance')('');
            setType(next);
          }}
        />
        <LineCard>
          <IconLine key="icon" value={icon ?? DEFAULT_ICON[type]} onChange={setIcon} />
          <NameLine key="name" {...facts} />
          {factLines(facts)}
          {/* For a card this is what was already spent; the worker counts it against the limit. */}
          <AmountLine key="opening" label={card ? 'Amount spent' : 'Initial balance'} value={values.opening_balance} onChange={edit('opening_balance')} error={errors.opening_balance} />
        </LineCard>
        <ThemedText variant="caption" style={styles.hint}>
          {HINTS[type]}
        </ThemedText>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  form: { gap: 12 },
  hint: { marginTop: -4, marginHorizontal: spacing.xs },
});
