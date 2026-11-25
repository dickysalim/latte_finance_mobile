import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { createAccount, type AccountType, type NewAccount } from '@/api';
import { Button } from '@/components/button';
import { Notice } from '@/components/notice';
import { Screen } from '@/components/screen';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import { toFormProblem } from '@/lib/errors';
import { fontFamily, palette, radius, spacing } from '@/theme';

type Field = 'name' | 'target_saving' | 'credit_limit' | 'bill_day' | 'opening_balance';

const TYPES: { type: AccountType; label: string }[] = [
  { type: 'bank_account', label: 'Balance' },
  { type: 'credit_card', label: 'Credit Card' },
  { type: 'saving_account', label: 'Saving' },
];

const digits = (text: string) => text.replace(/\D/g, '');
const toNumber = (text: string) => (text === '' ? undefined : Number(text));

/** Add Account (stories 14-16): name and type, the facts that belong to the type, and an optional opening balance. */
export default function NewAccountScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ type?: string }>();
  const [type, setType] = useState<AccountType>(TYPES.find((t) => t.type === params.type)?.type ?? 'bank_account');
  const [values, setValues] = useState<Record<Field, string>>({ name: '', target_saving: '', credit_limit: '', bill_day: '', opening_balance: '' });
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const set = (field: Field, filter: (t: string) => string = (t) => t) => (text: string) => {
    setValues((v) => ({ ...v, [field]: filter(text) }));
    setErrors((e) => ({ ...e, [field]: undefined }));
  };

  async function onSubmit() {
    const name = values.name.trim();
    const found: Partial<Record<Field, string>> = {};
    if (name.length < 1 || name.length > 60) found.name = 'Name must be 1 to 60 characters';
    if (type === 'credit_card') {
      if (!(Number(values.credit_limit) > 0)) found.credit_limit = 'Enter the card limit';
      if (values.bill_day !== '' && Number(values.bill_day) > 31) found.bill_day = 'Bill day is 1 to 31, or leave empty if unknown';
    }
    setErrors(found);
    setNotice(null);
    if (Object.keys(found).length > 0) return;

    const input: NewAccount = { name, type };
    if (type === 'saving_account') input.target_saving = toNumber(values.target_saving) ?? 0;
    if (type === 'credit_card') {
      input.credit_limit = Number(values.credit_limit);
      input.bill_day = toNumber(values.bill_day) ?? 0;
    }
    if (type !== 'credit_card' && values.opening_balance !== '') input.opening_balance = Number(values.opening_balance);

    setBusy(true);
    try {
      await createAccount(input);
      router.back();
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
    <Screen>
      <ThemedText variant="title" accessibilityRole="header">
        Add Account
      </ThemedText>

      <View style={styles.types} accessibilityRole="tablist">
        {TYPES.map((t) => {
          const selected = t.type === type;
          return (
            <Pressable
              key={t.type}
              accessibilityRole="tab"
              accessibilityState={{ selected }}
              onPress={() => setType(t.type)}
              style={[styles.type, selected && styles.typeOn]}
            >
              <ThemedText style={[styles.typeText, selected && styles.typeTextOn]}>{t.label}</ThemedText>
            </Pressable>
          );
        })}
      </View>

      <TextField label="Name" value={values.name} onChangeText={set('name')} error={errors.name} maxLength={60} autoCapitalize="words" />

      {type === 'credit_card' ? (
        <>
          <TextField
            label="Credit limit (Rp)"
            value={values.credit_limit}
            onChangeText={set('credit_limit', digits)}
            error={errors.credit_limit}
            keyboardType="number-pad"
          />
          <TextField
            label="Bill day"
            value={values.bill_day}
            onChangeText={set('bill_day', digits)}
            error={errors.bill_day}
            hint="Day of the month, 1 to 31. Leave empty if you do not know it."
            keyboardType="number-pad"
            maxLength={2}
          />
        </>
      ) : null}

      {type === 'saving_account' ? (
        <TextField
          label="Saving target (Rp)"
          value={values.target_saving}
          onChangeText={set('target_saving', digits)}
          error={errors.target_saving}
          hint="Leave empty for no target."
          keyboardType="number-pad"
        />
      ) : null}

      {type !== 'credit_card' ? (
        <TextField
          label="Opening balance (Rp)"
          value={values.opening_balance}
          onChangeText={set('opening_balance', digits)}
          error={errors.opening_balance}
          hint="Money already in this account. Optional."
          keyboardType="number-pad"
        />
      ) : null}

      {notice ? <Notice tone="error">{notice}</Notice> : null}
      <Button title="Add account" loading={busy} onPress={() => void onSubmit()} />
      <Button title="Cancel" variant="ghost" onPress={() => router.back()} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  types: { flexDirection: 'row', padding: 4, gap: 4, borderRadius: radius.full, backgroundColor: palette.appBorder },
  type: { flex: 1, alignItems: 'center', paddingVertical: spacing.sm, borderRadius: radius.full },
  typeOn: { backgroundColor: palette.surface, boxShadow: '0 1px 4px rgba(0, 0, 0, 0.12)' },
  typeText: { fontFamily: fontFamily.bodyMedium, fontSize: 14, color: palette.textMuted },
  typeTextOn: { color: palette.textHeading },
});
