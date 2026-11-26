import { useState } from 'react';

import { deactivateAccount } from '@/api';
import { useAuth } from '@/auth/provider';
import { BackButton } from '@/components/back-button';
import { Button } from '@/components/button';
import { Notice } from '@/components/notice';
import { PanelHeader } from '@/components/panel-header';
import { Screen } from '@/components/screen';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import { toFormProblem } from '@/lib/errors';
import { limits } from '@/lib/validation';

/** Delete account (story 46): closes the account for good. What the person wrote stays in the household. */
export default function DeleteAccountScreen() {
  const { me, signOut } = useAuth();
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string>();
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit() {
    if (!me) return;
    if (me.has_password && !password) return setError('Enter your current password');
    setNotice(null);
    setBusy(true);
    try {
      await deactivateAccount(me.has_password ? password : undefined);
      await signOut();
    } catch (e) {
      const p = toFormProblem(e);
      if (p.code === 'wrong_password') setError(p.message);
      else setNotice(p.message ?? 'Could not delete the account. Please try again.');
      setBusy(false);
    }
  }

  return (
    <Screen
      align="top"
      footer={
        <>
          {notice ? <Notice tone="error">{notice}</Notice> : null}
          <Button title="Delete my account" loading={busy} onPress={() => void onSubmit()} />
        </>
      }
    >
      <PanelHeader title="Delete Account" left={<BackButton />} />
      <ThemedText>This closes your account for good and logs you out everywhere. It cannot be undone.</ThemedText>
      <ThemedText>What you recorded stays in the household, with your name. If you own a household that others are in, the longest-standing member becomes its owner.</ThemedText>
      {me?.has_password ? (
        <TextField
          label="Current password"
          value={password}
          onChangeText={(text) => {
            setPassword(text);
            setError(undefined);
          }}
          error={error}
          secureTextEntry
          maxLength={limits.password}
          autoCapitalize="none"
          autoComplete="current-password"
        />
      ) : null}
    </Screen>
  );
}
