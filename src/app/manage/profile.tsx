import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { updateProfile, type Gender, type Me, type ProfileInput } from '@/api';
import { useAuth } from '@/auth/provider';
import { BackButton } from '@/components/back-button';
import { Button } from '@/components/button';
import { ChoicePills } from '@/components/choice-pills';
import { DatePicker } from '@/components/date-picker';
import { Notice } from '@/components/notice';
import { PanelHeader } from '@/components/panel-header';
import { Screen } from '@/components/screen';
import { SelectBox } from '@/components/select-box';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import { longDate } from '@/lib/calendar';
import { displayName } from '@/lib/displayName';
import { toFormProblem } from '@/lib/errors';
import { clean, cleanName, limits, typedName, typedUsername, validation, type FieldErrors } from '@/lib/validation';
import { palette, radius, spacing } from '@/theme';

type Field = 'name' | 'username' | 'date_of_birth';

const GENDERS: readonly { value: Gender; label: string }[] = [
  { value: 'male', label: 'Male' },
  { value: 'female', label: 'Female' },
  { value: 'prefer_not_to_say', label: 'Prefer not to say' },
];

/** My Profile (story 19): your name, username, gender and date of birth. */
export default function ProfileScreen() {
  const { me } = useAuth();
  // A page opened directly has no user yet: the form starts once it is read, so its fields are filled.
  return me ? <ProfileForm me={me} /> : null;
}

function ProfileForm({ me }: { me: Me }) {
  const router = useRouter();
  const { reload } = useAuth();
  const [values, setValues] = useState({ name: displayName(me.name), username: me.username ?? '', date_of_birth: me.date_of_birth ?? '' });
  const [gender, setGender] = useState<Gender | null>(me.gender);
  const [declined, setDeclined] = useState(me.date_of_birth_declined);
  const [errors, setErrors] = useState<FieldErrors<Field>>({});
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [picking, setPicking] = useState(false);

  const set = (field: Field, filter: (text: string) => string = (t) => t) => (text: string) => {
    setValues((v) => ({ ...v, [field]: filter(text) }));
    setErrors((e) => ({ ...e, [field]: undefined }));
  };

  async function onSubmit() {
    const input: ProfileInput & { name: string; username: string } = {
      name: cleanName(values.name),
      username: clean(values.username),
      date_of_birth_declined: declined,
    };
    if (gender) input.gender = gender;
    if (!declined) input.date_of_birth = values.date_of_birth;
    const found: FieldErrors<Field> = {
      name: validation.name(input.name),
      username: validation.username(input.username),
    };
    setErrors(found);
    setNotice(null);
    if (Object.values(found).some(Boolean)) return;

    setBusy(true);
    try {
      await updateProfile(input);
      await reload();
      router.back();
    } catch (error) {
      const p = toFormProblem(error);
      if (p.code === 'username_taken') setErrors({ username: p.message });
      else if (Object.keys(p.fields).length > 0) setErrors(p.fields);
      else setNotice(p.message ?? 'Could not save your profile. Please try again.');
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
          <Button title="Save" loading={busy} onPress={() => void onSubmit()} />
        </>
      }
    >
      <PanelHeader title="My Profile" left={<BackButton />} />
      <TextField
        label="Name"
        value={values.name}
        onChangeText={set('name', typedName)}
        error={errors.name}
        hint="Letters only, 2 to 50 characters."
        maxLength={limits.name}
        autoCapitalize="words"
        autoComplete="name"
      />
      <TextField label="Email" value={me.email} editable={false} hint="Email cannot be changed here." />
      <TextField
        label="Username"
        value={values.username}
        onChangeText={set('username', typedUsername)}
        error={errors.username}
        hint="Lowercase letters, numbers, . and _. 3 to 20 characters."
        maxLength={limits.username}
        autoCapitalize="none"
        autoCorrect={false}
      />
      <ChoicePills label="Gender" options={GENDERS} value={gender} onChange={setGender} />
      <View style={styles.birth}>
        <SelectBox
          label="Date of Birth"
          text={longDate(values.date_of_birth)}
          error={errors.date_of_birth}
          hint={declined ? undefined : 'Only you can see it.'}
          disabled={declined}
          onPress={() => setPicking(true)}
        />
        {picking ? (
          <DatePicker
            title="Date of Birth"
            value={values.date_of_birth}
            startYear={new Date().getFullYear() - 18}
            onClose={() => setPicking(false)}
            onPick={(date) => {
              set('date_of_birth')(date);
              setPicking(false);
            }}
          />
        ) : null}
        <Pressable
          accessibilityRole="checkbox"
          accessibilityLabel="Prefer not to say my date of birth"
          accessibilityState={{ checked: declined }}
          aria-checked={declined}
          onPress={() => {
            setDeclined((d) => !d);
            // Preferring not to say leaves the date empty.
            if (!declined) setValues((v) => ({ ...v, date_of_birth: '' }));
            setErrors((e) => ({ ...e, date_of_birth: undefined }));
          }}
          hitSlop={8}
          style={styles.decline}
        >
          <View style={[styles.check, declined && styles.checkOn]}>{declined ? <ThemedText style={styles.tick}>✓</ThemedText> : null}</View>
          <ThemedText variant="label">Prefer not to say</ThemedText>
        </Pressable>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  birth: { gap: spacing.sm },
  decline: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  check: { width: 22, height: 22, alignItems: 'center', justifyContent: 'center', borderRadius: radius.md / 2, borderWidth: 1, borderColor: palette.borderStrong, backgroundColor: palette.surface },
  checkOn: { backgroundColor: palette.brand, borderColor: palette.brand },
  tick: { fontSize: 14, lineHeight: 18, color: palette.onBrand },
});
