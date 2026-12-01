import { type Href } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { acceptInvite, listInvites, rejectInvite, type ReceivedInvite } from '@/api';
import { useAuth } from '@/auth/provider';
import { BackButton } from '@/components/back-button';
import { Button } from '@/components/button';
import { ConfirmSheet } from '@/components/confirm-sheet';
import { Notice } from '@/components/notice';
import { PanelHeader } from '@/components/panel-header';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { displayName } from '@/lib/displayName';
import { useLoaded } from '@/lib/useLoaded';
import { floatingRow, palette, spacing } from '@/theme';
import { useRouter } from '@/lib/useRouter';

/** Invites sent to you (story 10), opened from the bell on Home. */
export default function InvitesScreen() {
  const router = useRouter();
  const { reload } = useAuth();
  const { data, failed, retry } = useLoaded(listInvites);
  const [asking, setAsking] = useState<{ accept: boolean; invite: ReceivedInvite } | null>(null);
  const from = asking ? displayName(asking.invite.invited_by_name) : '';

  async function answer() {
    const { accept, invite } = asking!;
    if (!accept) {
      await rejectInvite(invite.invite_id);
      retry();
      return;
    }
    await acceptInvite(invite.invite_id);
    await reload();
    router.dismissTo('/' as Href);
  }

  return (
    <Screen align="top">
      <PanelHeader title="Invites" left={<BackButton />} />
      {failed ? (
        <>
          <Notice tone="error">Could not load your invites. Please try again.</Notice>
          <Button title="Try again" variant="secondary" onPress={retry} />
        </>
      ) : !data ? (
        <ActivityIndicator color={palette.brand} />
      ) : data.length === 0 ? (
        <ThemedText variant="caption" style={styles.empty}>
          No invites waiting.
        </ThemedText>
      ) : (
        data.map((invite) => (
          <View key={invite.invite_id} style={styles.card}>
            <ThemedText>{`${displayName(invite.invited_by_name)} invited you to their household.`}</ThemedText>
            <View style={styles.buttons}>
              <Button title="Accept" small style={styles.button} onPress={() => setAsking({ accept: true, invite })} />
              <Button title="Reject" variant="secondary" small style={styles.button} onPress={() => setAsking({ accept: false, invite })} />
            </View>
          </View>
        ))
      )}
      {asking ? (
        <ConfirmSheet
          title={asking.accept ? 'Join household?' : 'Reject invite?'}
          message={
            asking.accept
              ? `You move to the household ${from} invited you to and see its money instead of yours. Your own household is kept.`
              : `The invite from ${from} is removed.`
          }
          confirm={asking.accept ? 'Join' : 'Reject Invite'}
          fallback="That did not work. Please try again."
          onConfirm={answer}
          onClose={() => setAsking(null)}
        />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { ...floatingRow, padding: spacing.md, gap: spacing.sm },
  buttons: { flexDirection: 'row', gap: spacing.sm },
  button: { flex: 1 },
  empty: { textAlign: 'center' },
});
