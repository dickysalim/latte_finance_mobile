import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { createAccount, type AccountType, type NewAccount } from '@/api';
import { Button } from '@/components/button';
import { ChevronIcon } from '@/components/icons';
import { IconPicker } from '@/components/icon-picker';
import { MoneyField } from '@/components/money-field';
import { Notice } from '@/components/notice';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { TextField } from '@/components/text-field';
import { PanelHeader } from '@/components/panel-header';
import { DEFAULT_ICON, type AccountIconKey } from '@/lib/accountIcons';
import { toFormProblem } from '@/lib/errors';
import { fontFamily, palette, radius, spacing } from '@/theme';
import { useGoBack } from '@/lib/useGoBack';

type Field = 'name' | 'target_saving' | 'credit_limit' | 'bill_day' | 'opening_balance';

const TYPES: { value: AccountType; label: string }[] = [
  { value: 'bank_account', label: 'Balance' },
  { value: 'credit_card', label: 'Credit Card' },
  { value: 'saving_account', label: 'Saving' },
];

const digits = (text: string) => text.replace(/\D/g, '');
const toNumber = (text: string) => (text === '' ? undefined : Number(text));

/** Add Account (stories 14-16): name and type, the facts that belong to the type, and an optional opening balance. */
export default function NewAccountScreen() {
  const goBack = useGoBack();
  const params = useLocalSearchParams<{ type?: string }>();
  const [type, setType] = useState<AccountType>(TYPES.find((t) => t.value === params.type)?.value ?? 'bank_account');
  // Until the user picks one, the icon follows the account type.
  const [icon, setIcon] = useState<AccountIconKey | null>(null);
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
      <PanelHeader
        title="Add Account"
        left={
          <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={goBack} hitSlop={8} style={styles.back}>
            <ChevronIcon color={palette.textHeading} direction="left" />
          </Pressable>
        }
      />

      <IconPicker value={icon ?? DEFAULT_ICON[type]} onChange={setIcon} />
      <TextField label="Account Name" value={values.name} onChangeText={set('name')} error={errors.name} maxLength={60} autoCapitalize="words" />
      <View style={styles.typeField}>
        <ThemedText variant="label">Account Type</ThemedText>
        <View style={styles.types} accessibilityRole="tablist">
          {TYPES.map((t) => {
            const selected = t.value === type;
            return (
              <Pressable
                key={t.value}
                accessibilityRole="tab"
                accessibilityLabel={t.label}
                accessibilityState={{ selected }}
                onPress={() => {
                  // A balance and a card's spent amount are not the same figure, so it starts empty again.
                  if ((t.value === 'credit_card') !== (type === 'credit_card')) set('opening_balance')('');
                  setType(t.value);
                }}
                style={[styles.type, selected && styles.typeOn]}
              >
                <ThemedText style={[styles.typeText, selected && styles.typeTextOn]}>{t.label}</ThemedText>
              </Pressable>
            );
          })}
        </View>
      </View>

      {type === 'credit_card' ? (
        <>
          <MoneyField
            label="Credit limit (Rp)"
            value={values.credit_limit}
            onChange={set('credit_limit')}
            error={errors.credit_limit}
          />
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

const styles = StyleSheet.create({
  typeField: { gap: spacing.xs },
  types: { flexDirection: 'row', padding: 4, gap: 4, borderRadius: radius.full, backgroundColor: palette.appBorder },
  type: { flex: 1, alignItems: 'center', paddingVertical: spacing.sm, borderRadius: radius.full },
  typeOn: { backgroundColor: palette.surface, boxShadow: '0 1px 4px rgba(0, 0, 0, 0.12)' },
  typeText: { fontFamily: fontFamily.bodyMedium, fontSize: 14, color: palette.textMuted },
  typeTextOn: { color: palette.textHeading },
  back: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: radius.full, borderWidth: 1, borderColor: palette.borderStrong, backgroundColor: palette.surface },
});
