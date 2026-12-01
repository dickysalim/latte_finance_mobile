import { type Href } from 'expo-router';
import { useState } from 'react';

import { googleLogin, googleSignUp, signUp } from '@/api';
import { googleEnabled } from '@/auth/google-config';
import { setPendingEmail } from '@/auth/pending';
import { useAuth } from '@/auth/provider';
import { AuthHeader } from '@/components/auth-header';
import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { DividerLabel } from '@/components/divider-label';
import { GoogleButton } from '@/components/google-button';
import { Notice } from '@/components/notice';
import { ProfileFields } from '@/components/profile-fields';
import { Screen } from '@/components/screen';
import { TextField } from '@/components/text-field';
import { TextLink } from '@/components/text-link';
import { ThemedText } from '@/components/themed-text';
import { toFormProblem } from '@/lib/errors';
import { checkProfile, clean, limits, validation, type FieldErrors, type ProfileField } from '@/lib/validation';
import { useFields } from '@/lib/useFields';
import { useRouter } from '@/lib/useRouter';

type Field = 'email' | ProfileField;

export default function SignupScreen() {
  const router = useRouter();
  const { reload } = useAuth();
  const { values, errors, setErrors, set } = useFields<Field>({ email: '', username: '', name: '', password: '', repeat: '' });
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit() {
    const profile = checkProfile(values);
    const input = { email: clean(values.email), ...profile.input };
    const found: FieldErrors<Field> = { email: validation.email(input.email), ...profile.found };
    setErrors(found);
    setNotice(null);
    if (Object.values(found).some(Boolean)) return;

    setBusy(true);
    try {
      await signUp(input);
      setPendingEmail(input.email);
      router.replace('/check-email' as Href);
    } catch (error) {
      const p = toFormProblem(error);
      if (p.code === 'username_taken') setErrors({ username: p.message });
      else if (Object.keys(p.fields).length > 0) setErrors(p.fields);
      else setNotice(p.message ?? 'Could not sign you up. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  async function onGoogle(idToken: string) {
    setBusy(true);
    setNotice(null);
    try {
      await googleSignUp(idToken);
      await googleLogin(idToken);
      await reload();
    } catch (error) {
      setNotice(toFormProblem(error).message ?? 'Google sign-up did not finish. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <AuthHeader title="Create your account" subtitle="Takes a minute. We will email you a link to confirm it." />
      <Card>
        <TextField
          label="Email"
          value={values.email}
          maxLength={limits.email}
          onChangeText={set('email')}
          error={errors.email}
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
          textContentType="emailAddress"
          keyboardType="email-address"
        />
        <ProfileFields values={values} errors={errors} set={set} onSubmit={() => void onSubmit()} />
        {notice ? <Notice tone="error">{notice}</Notice> : null}
        <Button title="Create account" loading={busy} onPress={() => void onSubmit()} />

        {googleEnabled ? (
          <>
            <DividerLabel>or</DividerLabel>
            {/* Room for Sign in with Apple here (story 55, iOS only, later). */}
            <GoogleButton
              title="Sign up with Google"
              disabled={busy}
              onIdToken={(idToken) => void onGoogle(idToken)}
              onError={() => setNotice('Google sign-up did not finish. Please try again.')}
            />
          </>
        ) : null}
      </Card>
      <ThemedText style={{ textAlign: 'center' }}>
        Already have an account? <TextLink href={'/login' as Href}>Log in</TextLink>
      </ThemedText>
    </Screen>
  );
}
