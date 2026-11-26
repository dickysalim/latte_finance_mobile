import { useRouter } from 'expo-router';
import { useState } from 'react';

import { changePassword } from '@/api';
import { useAuth } from '@/auth/provider';
import { BackButton } from '@/components/back-button';
import { Button } from '@/components/button';
import { Notice } from '@/components/notice';
import { PanelHeader } from '@/components/panel-header';
import { PasswordFields } from '@/components/password-fields';
import { Screen } from '@/components/screen';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import { toFormProblem } from '@/lib/errors';
import { limits, validation } from '@/lib/validation';

type Field = 'current_password' | 'new_password' | 'repeat';

/** Change Password (story: Alice changes her password). Other devices are logged out. */
export default function PasswordScreen() {
  const router = useRouter();
  const { me } = useAuth();
  const [values, setValues] = useState<Record<Field, string>>({ current_password: '', new_password: '', repeat: '' });
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [notice, setNotice] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  const set = (field: Field) => (text: string) => {
    setValues((v) => ({ ...v, [field]: text }));
    setErrors((e) => ({ ...e, [field]: undefined }));
    setSaved(false);
  };

  async function onSubmit() {
    const username = me?.username ?? '';
    const found: Partial<Record<Field, string>> = {
      current_password: values.current_password ? undefined : 'Enter your current password',
      new_password: validation.password(values.new_password, username),
      repeat: validation.repeat(values.new_password, values.repeat),
    };
    setErrors(found);
    setNotice(null);
    if (Object.values(found).some(Boolean)) return;

    setBusy(true);
    try {
      await changePassword({ current_password: values.current_password, new_password: values.new_password });
      setValues({ current_password: '', new_password: '', repeat: '' });
      setSaved(true);
    } catch (error) {
      const p = toFormProblem(error);
      if (p.code === 'wrong_password') setErrors({ current_password: p.message });
      else if (Object.keys(p.fields).length > 0) setErrors(p.fields);
      else setNotice(p.message ?? 'Could not change the password. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  const header = <PanelHeader title="Change Password" left={<BackButton />} />;

  if (me && !me.has_password) {
    return (
      <Screen align="top">
        {header}
        <ThemedText>No password is set for this account.</ThemedText>
      </Screen>
    );
  }

  return (
    <Screen
      align="top"
      footer={
        <>
          {notice ? <Notice tone="error">{notice}</Notice> : null}
          {saved ? <Notice tone="success">Password changed. Your other devices are logged out.</Notice> : null}
          <Button title={saved ? 'Done' : 'Change Password'} loading={busy} onPress={() => (saved ? router.back() : void onSubmit())} />
        </>
      }
    >
      {header}
      <TextField
        label="Current password"
        value={values.current_password}
        onChangeText={set('current_password')}
        error={errors.current_password}
        secureTextEntry
        maxLength={limits.password}
        autoCapitalize="none"
        autoComplete="current-password"
      />
      <PasswordFields
        label="New password"
        password={values.new_password}
        repeat={values.repeat}
        onPassword={set('new_password')}
        onRepeat={set('repeat')}
        passwordError={errors.new_password}
        repeatError={errors.repeat}
        username={me?.username ?? ''}
        onSubmit={() => void onSubmit()}
      />
    </Screen>
  );
}
