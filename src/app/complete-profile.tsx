import { useState } from 'react';

import { completeProfile } from '@/api';
import { useAuth } from '@/auth/provider';
import { AuthHeader } from '@/components/auth-header';
import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { Notice } from '@/components/notice';
import { PasswordFields } from '@/components/password-fields';
import { Screen } from '@/components/screen';
import { TextField } from '@/components/text-field';
import { displayName } from '@/lib/displayName';
import { toFormProblem } from '@/lib/errors';
import { clean, cleanName, limits, typedName, typedUsername, validation, type FieldErrors } from '@/lib/validation';

type Field = 'username' | 'name' | 'password' | 'repeat';

/** First login of a Google user: pick a username, confirm the name, add a password. */
export default function CompleteProfileScreen() {
  const { me, reload, signOut } = useAuth();
  const [values, setValues] = useState({ username: '', name: displayName(me?.name), password: '', repeat: '' });
  const [errors, setErrors] = useState<FieldErrors<Field>>({});
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const set = (field: Field, filter: (text: string) => string = (text) => text) => (text: string) => {
    setValues((v) => ({ ...v, [field]: filter(text) }));
    setErrors((e) => ({ ...e, [field]: undefined }));
  };

  async function onSubmit() {
    const input = { username: clean(values.username), name: cleanName(values.name), password: values.password };
    const found: FieldErrors<Field> = {
      username: validation.username(input.username),
      name: validation.name(input.name),
      password: validation.password(input.password, input.username),
      repeat: validation.repeat(values.password, values.repeat),
    };
    setErrors(found);
    setNotice(null);
    if (Object.values(found).some(Boolean)) return;

    setBusy(true);
    try {
      await completeProfile(input);
      await reload();
    } catch (error) {
      const p = toFormProblem(error);
      if (p.code === 'username_taken') setErrors({ username: p.message });
      else if (p.code === 'profile_completed') await reload();
      else if (Object.keys(p.fields).length > 0) setErrors(p.fields);
      else setNotice(p.message ?? 'Could not save your profile. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <AuthHeader
        title="Finish your profile"
        subtitle="Pick a username and a password. You can then log in with Google or with them."
      />
      <Card>
        <TextField
          label="Username"
          value={values.username}
          onChangeText={set('username', typedUsername)}
          error={errors.username}
          hint="Lowercase letters, numbers, . and _. 3 to 20 characters."
          maxLength={limits.username}
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="username-new"
        />
        <TextField
          label="Name"
          value={values.name}
          hint="Letters only, 2 to 50 characters."
          maxLength={limits.name}
          onChangeText={set('name', typedName)}
          error={errors.name}
          autoCapitalize="words"
          autoComplete="name"
        />
        <PasswordFields
          password={values.password}
          repeat={values.repeat}
          onPassword={set('password')}
          onRepeat={set('repeat')}
          passwordError={errors.password}
          repeatError={errors.repeat}
          username={clean(values.username)}
          onSubmit={() => void onSubmit()}
        />
        {notice ? <Notice tone="error">{notice}</Notice> : null}
        <Button title="Continue" loading={busy} onPress={() => void onSubmit()} />
      </Card>
      <Button variant="ghost" title="Log out" onPress={() => void signOut()} />
    </Screen>
  );
}
