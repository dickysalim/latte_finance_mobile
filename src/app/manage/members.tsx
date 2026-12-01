import { type Href } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import {
  cancelInvite,
  leaveHousehold,
  listMembers,
  listSentInvites,
  makeOwner,
  onInvitesChanged,
  removeMember,
  resendInvite,
  type Member,
  type SentInvite,
} from '@/api';
import { useAuth } from '@/auth/provider';
import { AddButton } from '@/components/add-button';
import { BackButton } from '@/components/back-button';
import { Button } from '@/components/button';
import { ChoicePills } from '@/components/choice-pills';
import { ConfirmSheet } from '@/components/confirm-sheet';
import { Notice } from '@/components/notice';
import { PanelHeader } from '@/components/panel-header';
import { Screen } from '@/components/screen';
import { Sheet } from '@/components/sheet';
import { ThemedText } from '@/components/themed-text';
import { displayName, householdLabel } from '@/lib/displayName';
import { useLoaded } from '@/lib/useLoaded';
import { floatingRow, palette, spacing } from '@/theme';
import { useRouter } from '@/lib/useRouter';

const TABS = [
  { value: 'members', label: 'Members' },
  { value: 'invites', label: 'Invites' },
] as const;

const INVITE_STATUS = { open: 'Waiting', accepted: 'Accepted', rejected: 'Rejected', cancelled: 'Cancelled' } as const;

type Asking =
  | { kind: 'owner' | 'remove'; member: Member }
  | { kind: 'withdraw' | 'resend'; invite: SentInvite }
  | { kind: 'leave' };

const load = async () => {
  const [members, invites] = await Promise.all([listMembers(), listSentInvites()]);
  return { members, invites };
};

/** Household Member (stories 38 to 48): who is here, who was invited, and leaving. */
export default function MembersScreen() {
  const router = useRouter();
  const { me, reload } = useAuth();
  const { data, failed, retry } = useLoaded(load, onInvitesChanged);
  const [tab, setTab] = useState<(typeof TABS)[number]['value']>('members');
  const [picked, setPicked] = useState<Member | null>(null);
  const [asking, setAsking] = useState<Asking | null>(null);
  const [notice, setNotice] = useState<{ tone: 'error' | 'success'; text: string } | null>(null);
  // One row per email: the list is newest first, and a resend leaves the old invite behind.
  const invites = data?.invites.filter((invite, i, all) => all.findIndex((x) => x.email === invite.email) === i) ?? [];
  const owner = me?.is_owner ?? false;
  const household = me?.household_name || householdLabel(me?.household_owner_name) || 'this household';

  const question = asking ? ask(asking) : null;

  /** What the confirm panel says and does. */
  function ask(what: Asking) {
    switch (what.kind) {
      case 'owner':
        return {
          title: 'Make owner?',
          message: `${displayName(what.member.name)} becomes the owner of ${household}. You stay as a member and can no longer invite or remove people.`,
          confirm: 'Make Owner',
          run: async () => {
            await makeOwner(what.member.user_id);
            await reload();
            retry();
          },
        };
      case 'remove':
        return {
          title: 'Remove member?',
          message: `${displayName(what.member.name)} goes back to their own household. What they recorded stays here.`,
          confirm: 'Remove',
          run: async () => {
            await removeMember(what.member.user_id);
            retry();
          },
        };
      case 'withdraw':
        return {
          title: 'Withdraw invite?',
          message: `The link sent to ${what.invite.email} stops working.`,
          confirm: 'Withdraw',
          run: async () => {
            await cancelInvite(what.invite.invite_id);
            retry();
          },
        };
      case 'resend':
        return {
          title: 'Resend invite?',
          message: `A new link is emailed to ${what.invite.email}. The old one stops working.`,
          confirm: 'Resend',
          run: async () => {
            const { email_sent } = await resendInvite(what.invite.invite_id);
            setNotice(
              email_sent
                ? { tone: 'success', text: `Invite sent again to ${what.invite.email}.` }
                : { tone: 'error', text: 'The email did not send. Please try again later.' },
            );
            retry();
          },
        };
      case 'leave':
        return {
          title: 'Leave household?',
          message: `You go back to your own household. What you recorded in ${household} stays there.`,
          confirm: 'Leave',
          run: async () => {
            await leaveHousehold();
            await reload();
            router.dismissTo('/' as Href);
          },
        };
    }
  }

  return (
    <Screen
      align="top"
      footer={me?.can_leave ? <Button title="Leave Household" variant="secondary" onPress={() => setAsking({ kind: 'leave' })} /> : undefined}
    >
      <PanelHeader
        title="Household Member"
        left={<BackButton />}
        right={owner ? <AddButton label="Invite" title="Invite" onPress={() => router.push('/manage/member-invite' as Href)} /> : null}
      />
      <ChoicePills options={TABS} value={tab} onChange={(next) => setTab(next as typeof tab)} />
      {failed ? (
        <>
          <Notice tone="error">Could not load the household. Please try again.</Notice>
          <Button title="Try again" variant="secondary" onPress={retry} />
        </>
      ) : !data ? (
        <ActivityIndicator color={palette.brand} />
      ) : tab === 'members' ? (
        data.members.map((member) => {
          const you = member.user_id === me?.id;
          return (
            <Pressable
              key={member.user_id}
              accessibilityRole={owner && !you ? 'button' : undefined}
              accessibilityLabel={owner && !you ? `Manage ${displayName(member.name)}` : undefined}
              disabled={!owner || you}
              onPress={() => setPicked(member)}
              style={styles.row}
            >
              <View style={styles.grow}>
                <ThemedText variant="rowTitle" numberOfLines={1}>
                  {you ? `${displayName(member.name)} (you)` : displayName(member.name)}
                </ThemedText>
                {member.username ? <ThemedText variant="rowDetail">{`@${member.username}`}</ThemedText> : null}
              </View>
              {member.is_owner ? <ThemedText variant="rowDetail">Owner</ThemedText> : null}
            </Pressable>
          );
        })
      ) : invites.length === 0 ? (
        <ThemedText variant="caption" style={styles.centered}>
          No invites yet.
        </ThemedText>
      ) : (
        invites.map((invite) => (
          <View key={invite.invite_id} style={styles.invite}>
            <ThemedText numberOfLines={1} style={styles.centered}>
              {invite.email}
            </ThemedText>
            <ThemedText variant="caption" style={styles.centered}>
              {invite.expired ? 'Expired' : INVITE_STATUS[invite.status]}
            </ThemedText>
            {owner && invite.status === 'open' ? (
              <View style={styles.buttons}>
                <Button
                  title="Resend"
                  accessibilityLabel={`Resend invite to ${invite.email}`}
                  small
                  style={styles.grow}
                  onPress={() => {
                    setNotice(null);
                    setAsking({ kind: 'resend', invite });
                  }}
                />
                <Button
                  title="Withdraw"
                  accessibilityLabel={`Withdraw invite to ${invite.email}`}
                  variant="secondary"
                  small
                  style={styles.grow}
                  onPress={() => setAsking({ kind: 'withdraw', invite })}
                />
              </View>
            ) : null}
          </View>
        ))
      )}
      {notice && tab === 'invites' ? <Notice tone={notice.tone}>{notice.text}</Notice> : null}
      {picked ? (
        <Sheet title={displayName(picked.name)} onClose={() => setPicked(null)}>
          <Button
            title="Make Owner"
            onPress={() => {
              setPicked(null);
              setAsking({ kind: 'owner', member: picked });
            }}
          />
          {/* Someone whose own household this is has nowhere to go back to. */}
          {picked.is_home ? null : (
            <Button
              title="Remove from Household"
              variant="secondary"
              onPress={() => {
                setPicked(null);
                setAsking({ kind: 'remove', member: picked });
              }}
            />
          )}
          <Button title="Cancel" variant="ghost" onPress={() => setPicked(null)} />
        </Sheet>
      ) : null}
      {question ? (
        <ConfirmSheet
          title={question.title}
          message={question.message}
          confirm={question.confirm}
          fallback="That did not work. Please try again."
          onConfirm={question.run}
          onClose={() => setAsking(null)}
        />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { ...floatingRow, flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.md, minHeight: 72 },
  grow: { flex: 1 },
  centered: { textAlign: 'center' },
  invite: { ...floatingRow, padding: spacing.md, gap: spacing.xs },
  buttons: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm },
});
