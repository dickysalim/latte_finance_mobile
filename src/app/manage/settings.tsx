import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { getSetting, updateHousehold, updateSetting, type SavingsMetric } from '@/api';
import { useAuth } from '@/auth/provider';
import { BackButton } from '@/components/back-button';
import { Button } from '@/components/button';
import { ChoicePills } from '@/components/choice-pills';
import { MoneyField } from '@/components/money-field';
import { Notice } from '@/components/notice';
import { PanelHeader } from '@/components/panel-header';
import { Screen } from '@/components/screen';
import { SelectBox } from '@/components/select-box';
import { Sheet } from '@/components/sheet';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import { householdLabel } from '@/lib/displayName';
import { toFormProblem } from '@/lib/errors';
import { timezoneOptions } from '@/lib/timezones';
import { palette, radius, spacing } from '@/theme';
import { useGoBack } from '@/lib/useGoBack';

type Field = 'name' | 'cycle_start_day' | 'savings_target_amount' | 'timezone';

const METRICS: { value: SavingsMetric; label: string; note: string }[] = [
  { value: 'net_balance', label: 'Net Balance', note: 'Bank money minus what the credit cards owe. Savings are not counted.' },
  { value: 'net_worth', label: 'Net Worth', note: 'Net balance plus the money in your savings.' },
];

const digits = (text: string) => text.replace(/\D/g, '');

/** Household Settings (story 13): the household's name (owner only), cycle start day, savings target and time zone. */
export default function SettingsScreen() {
  const goBack = useGoBack();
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

  const [picking, setPicking] = useState(false);
  const zones = timezoneOptions(values?.timezone ?? '');

  const set = (field: Exclude<Field, 'name'>, filter: (t: string) => string = (t) => t) => (text: string) => {
    setValues((v) => (v ? { ...v, [field]: filter(text) } : v));
    setErrors((e) => ({ ...e, [field]: undefined }));
  };

  async function onSubmit() {
    if (!values) return;
    const day = Number(values.cycle_start_day);
    const timezone = values.timezone;
    const found: Partial<Record<Field, string>> = {};
    if (!(day >= 1 && day <= 31)) found.cycle_start_day = 'Cycle start day must be 1 to 31';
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
      goBack();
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
          <MoneyField
            label="Savings target (Rp)"
            value={values.savings_target_amount}
            onChange={set('savings_target_amount')}
            error={errors.savings_target_amount}
            hint="How much to grow each cycle. 0 for no target."
          />
          <View style={{ gap: spacing.xs }}>
            <ChoicePills label="Target measured by" options={METRICS} value={metric} onChange={setMetric} />
            <ThemedText variant="caption">{METRICS.find((m) => m.value === metric)?.note}</ThemedText>
          </View>
          <SelectBox
            label="Time zone"
            text={zones.find((z) => z.value === values.timezone)?.label ?? values.timezone}
            error={errors.timezone}
            hint="Used for today and for your cycles."
            onPress={() => setPicking(true)}
          />
          {picking ? (
            <Sheet title="Time zone" onClose={() => setPicking(false)}>
              <ScrollView>
                {zones.map((z) => (
                  <Pressable
                    key={z.value}
                    accessibilityRole="button"
                    accessibilityLabel={z.label}
                    accessibilityState={{ selected: z.value === values.timezone }}
                    onPress={() => {
                      set('timezone')(z.value);
                      setPicking(false);
                    }}
                    style={[styles.zone, z.value === values.timezone && styles.zoneOn]}
                  >
                    <ThemedText variant="bodyStrong">{z.label}</ThemedText>
                  </Pressable>
                ))}
              </ScrollView>
            </Sheet>
          ) : null}
        </>
      ) : notice ? null : (
        <ActivityIndicator color={palette.primary} />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  zone: { paddingVertical: spacing.md, paddingHorizontal: spacing.md, borderRadius: radius.lg },
  zoneOn: { backgroundColor: palette.surfacePressed },
});
