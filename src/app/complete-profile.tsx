import { useState } from 'react';

import { completeProfile } from '@/api';
import { useAuth } from '@/auth/provider';
import { AuthHeader } from '@/components/auth-header';
import { Button } from '@/components/button';
import { LogOutSheet } from '@/components/log-out-sheet';
import { Card } from '@/components/card';
import { Notice } from '@/components/notice';
import { ProfileFields } from '@/components/profile-fields';
import { Screen } from '@/components/screen';
import { displayName } from '@/lib/displayName';
import { toFormProblem } from '@/lib/errors';
import { checkProfile, type ProfileField } from '@/lib/validation';
import { useFields } from '@/lib/useFields';

/** First login of a Google user: pick a username, confirm the name, add a password. */
export default function CompleteProfileScreen() {
  const { me, reload } = useAuth();
  const [leaving, setLeaving] = useState(false);
  const { values, errors, setErrors, set } = useFields<ProfileField>({ username: '', name: displayName(me?.name), password: '', repeat: '' });
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit() {
    const { input, found } = checkProfile(values);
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
        <ProfileFields values={values} errors={errors} set={set} onSubmit={() => void onSubmit()} />
        {notice ? <Notice tone="error">{notice}</Notice> : null}
        <Button title="Continue" loading={busy} onPress={() => void onSubmit()} />
      </Card>
      <Button variant="ghost" title="Log out" onPress={() => setLeaving(true)} />
      {leaving ? <LogOutSheet onClose={() => setLeaving(false)} /> : null}
    </Screen>
  );
}
