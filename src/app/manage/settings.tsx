import { useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';

import { getSetting, updateHousehold, updateSetting, type SavingsMetric } from '@/api';
import { useAuth } from '@/auth/provider';
import { BackButton } from '@/components/back-button';
import { Button } from '@/components/button';
import { ChoicePills } from '@/components/choice-pills';
import { Notice } from '@/components/notice';
import { PanelHeader } from '@/components/panel-header';
import { Screen } from '@/components/screen';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import { householdLabel } from '@/lib/displayName';
import { toFormProblem } from '@/lib/errors';
import { palette, spacing } from '@/theme';

type Field = 'name' | 'cycle_start_day' | 'savings_target_amount' | 'timezone';

const METRICS: { value: SavingsMetric; label: string; note: string }[] = [
  { value: 'net_balance', label: 'Net Balance', note: 'Bank money minus what the credit cards owe. Savings are not counted.' },
  { value: 'net_worth', label: 'Net Worth', note: 'Net balance plus the money in your savings.' },
];

const digits = (text: string) => text.replace(/\D/g, '');

/** Household Settings (story 13): the household's name (owner only), cycle start day, savings target and time zone. */
export default function SettingsScreen() {
  const router = useRouter();
  const { me, reload } = useAuth();
  const [typedHousehold, setTypedHousehold] = useState<string | null>(null);
  const household = typedHousehold ?? me?.household_name ?? '';
  const [values, setValues] = useState<Record<Exclude<Field, 'name'>, string> | null>(null);
  const [metric, setMetric] = useState<SavingsMetric>('net_balance');
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const s = await getSetting();
      setNotice(null);
      setMetric(s.savings_target_metrics);
      setValues({ cycle_start_day: String(s.cycle_start_day), savings_target_amount: String(s.savings_target_amount), timezone: s.timezone });
    } catch (error) {
      setNotice(toFormProblem(error).message ?? 'Could not load the settings.');
    }
  }, []);

  useEffect(() => {
    // Reads the saved settings (external system) once when the page opens.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  const set = (field: Exclude<Field, 'name'>, filter: (t: string) => string = (t) => t) => (text: string) => {
    setValues((v) => (v ? { ...v, [field]: filter(text) } : v));
    setErrors((e) => ({ ...e, [field]: undefined }));
  };

  async function onSubmit() {
    if (!values) return;
    const day = Number(values.cycle_start_day);
    const timezone = values.timezone.trim();
    const found: Partial<Record<Field, string>> = {};
    if (!(day >= 1 && day <= 31)) found.cycle_start_day = 'Cycle start day must be 1 to 31';
    if (timezone === '') found.timezone = 'Enter a time zone';
    setErrors(found);
    setNotice(null);
    if (Object.keys(found).length > 0) return;

    setBusy(true);
    try {
      await updateSetting({
        cycle_start_day: day,
        savings_target_amount: Number(values.savings_target_amount),
        savings_target_metrics: metric,
        timezone,
      });
      if (me?.is_owner && household.trim() !== (me.household_name ?? '')) {
        await updateHousehold(household.trim());
        await reload();
      }
      router.back();
    } catch (error) {
      const p = toFormProblem(error);
      if (Object.keys(p.fields).length > 0) setErrors(p.fields);
      else setNotice(p.message ?? 'Could not save the settings. Please try again.');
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
          {values ? (
            <Button title="Save" loading={busy} onPress={() => void onSubmit()} />
          ) : notice ? (
            <Button title="Try again" onPress={() => void load()} />
          ) : null}
        </>
      }
    >
      <PanelHeader title="Household Settings" left={<BackButton />} />
      {values ? (
        <>
          <TextField
            label="Household name"
            value={household}
            onChangeText={(text) => {
              setTypedHousehold(text);
              setErrors((e) => ({ ...e, name: undefined }));
            }}
            error={errors.name}
            placeholder={householdLabel(me?.household_owner_name)}
            hint={me?.is_owner ? 'Optional, 40 characters at most.' : 'Only the owner can change it.'}
            editable={!!me?.is_owner}
            maxLength={40}
          />
          <TextField
            label="Cycle start day"
            value={values.cycle_start_day}
            onChangeText={set('cycle_start_day', digits)}
            error={errors.cycle_start_day}
            hint="Day of the month a new cycle starts, 1 to 31. Past months are recalculated."
            keyboardType="number-pad"
            maxLength={2}
          />
          <TextField
            label="Savings target (Rp)"
            value={values.savings_target_amount}
            onChangeText={set('savings_target_amount', digits)}
            error={errors.savings_target_amount}
            hint="How much to grow each cycle. 0 for no target."
            keyboardType="number-pad"
          />
          <View style={{ gap: spacing.xs }}>
            <ChoicePills label="Target measured by" options={METRICS} value={metric} onChange={setMetric} />
            <ThemedText variant="caption">{METRICS.find((m) => m.value === metric)?.note}</ThemedText>
          </View>
          <TextField
            label="Time zone"
            value={values.timezone}
            onChangeText={set('timezone')}
            error={errors.timezone}
            hint="For example Asia/Jakarta."
            autoCapitalize="none"
            autoCorrect={false}
          />
        </>
      ) : notice ? null : (
        <ActivityIndicator color={palette.primary} />
      )}
    </Screen>
  );
}
