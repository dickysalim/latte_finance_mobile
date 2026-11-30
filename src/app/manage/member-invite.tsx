import { useState } from 'react';

import { createInvite } from '@/api';
import { BackButton } from '@/components/back-button';
import { Button } from '@/components/button';
import { Notice } from '@/components/notice';
import { PanelHeader } from '@/components/panel-header';
import { Screen } from '@/components/screen';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import { toFormProblem } from '@/lib/errors';
import { useGoBack } from '@/lib/useGoBack';
import { clean, validation } from '@/lib/validation';

/** Invite someone by email (story 38). Owner only. */
export default function MemberInviteScreen() {
  const goBack = useGoBack();
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | undefined>();
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function send() {
    const address = clean(email);
    const found = validation.email(address);
    setError(found);
    setNotice(null);
    if (found) return;
    setBusy(true);
    try {
      const { email_sent } = await createInvite(address);
      if (email_sent) goBack();
      else setNotice('The invite was saved, but the email did not send. Withdraw it and invite again later.');
    } catch (e) {
      const p = toFormProblem(e);
      if (p.fields.email) setError(p.fields.email);
      else setNotice(p.message ?? 'Could not send the invite.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen align="top" footer={<Button title="Send Invite" loading={busy} onPress={() => void send()} />}>
      <PanelHeader title="Invite" left={<BackButton />} />
      <ThemedText>They get an email with a link that works for 24 hours. Someone who already has an account can also accept from the bell on their home screen.</ThemedText>
      <TextField
        label="Email"
        value={email}
        onChangeText={(text) => {
          setEmail(text);
          setError(undefined);
        }}
        error={error}
        maxLength={254}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        onSubmitEditing={() => void send()}
      />
      {notice ? <Notice tone="error">{notice}</Notice> : null}
    </Screen>
  );
}
