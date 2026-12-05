import { type Href } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { cancelInvite, leaveHousehold, listMembers, listSentInvites, makeOwner, onInvitesChanged, removeMember, resendInvite, type Member, type SentInvite } from '@/api';
import { useAuth } from '@/auth/provider';
import { BackButton } from '@/components/back-button';
import { Button } from '@/components/button';
import { ChoicePills } from '@/components/choice-pills';
import { ConfirmSheet } from '@/components/confirm-sheet';
import { Fab } from '@/components/fab';
import { ChevronIcon } from '@/components/icons';
import { PanelHeader } from '@/components/panel-header';
import { ListCard } from '@/components/plans/list-card';
import { Moving } from '@/components/plans/moving';
import { Pill } from '@/components/plans/ranked-card';
import { Screen } from '@/components/screen';
import { Sheet } from '@/components/sheet';
import { SkeletonRows, StateCard } from '@/components/state-card';
import { ThemedText } from '@/components/themed-text';
import { displayName, householdLabel } from '@/lib/displayName';
import { useSpot } from '@/lib/spot';
import { useLoaded } from '@/lib/useLoaded';
import { useRouter } from '@/lib/useRouter';
import { floatingRow, fontFamily, palette, radius, spacing } from '@/theme';

const TABS = [
  { value: 'members', label: 'Members' },
  { value: 'invites', label: 'Invites' },
] as const;
type Tab = (typeof TABS)[number]['value'];

const ENDED = { rejected: 'Rejected', cancelled: 'Cancelled' } as const;

type Asking = { kind: 'owner' | 'remove'; member: Member } | { kind: 'withdraw' | 'resend'; invite: SentInvite } | { kind: 'leave' };

const load = async () => {
  const [members, invites] = await Promise.all([listMembers(), listSentInvites()]);
  return { members, invites };
};

/** Household Member (stories 38 to 48): who is here, who was invited, and leaving. */
export default function MembersScreen() {
  const router = useRouter();
  const { me, reload } = useAuth();
  const { data, failed, retry } = useLoaded(load, onInvitesChanged);
  const spot = useSpot();
  const [tab, setTab] = useState<Tab>(spot === 'invites' ? 'invites' : 'members');
  // Back from sending one, the invites are on show.
  const [shown, setShown] = useState(spot);
  if (spot !== shown) {
    setShown(spot);
    if (spot === 'invites') setTab('invites');
  }
  const [picked, setPicked] = useState<Member | null>(null);
  const [asking, setAsking] = useState<Asking | null>(null);
  // How the last resend went, said on that invite's own card.
  const [resent, setResent] = useState<{ email: string; sent: boolean } | null>(null);
  // One row per email: the list is newest first, and a resend leaves the old invite behind. Who accepted is under Members.
  const invites = data?.invites.filter((invite, i, all) => all.findIndex((x) => x.email === invite.email) === i).filter((invite) => invite.status !== 'accepted') ?? [];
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
          danger: true,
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
          danger: true,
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
            setResent({ email: what.invite.email, sent: email_sent });
            retry();
          },
        };
      case 'leave':
        return {
          title: 'Leave household?',
          message: `You go back to your own household. What you recorded in ${household} stays there.`,
          confirm: 'Leave',
          danger: true,
          run: async () => {
            await leaveHousehold();
            await reload();
            router.dismissTo('/' as Href);
          },
        };
    }
  }

  const footing = (invite: SentInvite) => {
    if (resent?.email === invite.email) return resent.sent ? 'Sent again just now' : 'The email did not send. Please try again later.';
    return invite.expired ? 'Link no longer works' : 'Waiting for an answer';
  };

  return (
    <Screen
      align="top"
      floating={owner ? <Fab label="Invite" onPress={() => router.push('/manage/member-invite' as Href)} /> : undefined}
      footer={me?.can_leave ? <Button title="Leave Household" variant="secondary" onPress={() => setAsking({ kind: 'leave' })} /> : undefined}
    >
      <PanelHeader title="Household Member" left={<BackButton />} />
      <View style={styles.page}>
        <ChoicePills options={TABS} value={tab} equal onChange={setTab} />
        {failed ? (
          <StateCard title="Could not load the household" text="Check the connection and try again." onRetry={retry} />
        ) : !data ? (
          <SkeletonRows />
        ) : tab === 'members' ? (
          <>
            <ThemedText style={styles.heading}>{`${household} · ${data.members.length} ${data.members.length === 1 ? 'member' : 'members'}`}</ThemedText>
            <ListCard>
              {data.members.map((member) => {
                const you = member.user_id === me?.id;
                const manage = owner && !you;
                return (
                  <Pressable
                    key={member.user_id}
                    accessibilityRole={manage ? 'button' : undefined}
                    accessibilityLabel={manage ? `Manage ${displayName(member.name)}` : undefined}
                    disabled={!manage}
                    onPress={() => setPicked(member)}
                    style={({ pressed }) => [styles.row, pressed && styles.pressed]}
                  >
                    <Initial name={displayName(member.name)} you={you} />
                    <View style={styles.grow}>
                      <ThemedText variant="rowTitle">{you ? `${displayName(member.name)} (you)` : displayName(member.name)}</ThemedText>
                      {member.username ? <ThemedText variant="caption">{`@${member.username}`}</ThemedText> : null}
                    </View>
                    {member.is_owner ? (
                      <View>
                        <Pill label="Owner" tone="grey" />
                      </View>
                    ) : null}
                    <View style={styles.way}>{manage ? <ChevronIcon color={palette.textHint} direction="right" size={16} /> : null}</View>
                  </Pressable>
                );
              })}
            </ListCard>
          </>
        ) : invites.length === 0 ? (
          <StateCard title="No invites yet." />
        ) : (
          invites.map((invite) => {
            const open = invite.status === 'open';
            const ended = invite.expired ? 'Expired' : invite.status === 'rejected' || invite.status === 'cancelled' ? ENDED[invite.status] : null;
            const failedSend = resent?.email === invite.email && !resent.sent;
            return (
              <Moving key={invite.email} style={styles.card}>
                <View style={styles.row}>
                  <View style={styles.mark}>
                    <Svg width={18} height={18} viewBox="0 0 24 24">
                      <Path d="M4 6h16v12H4zM4 7l8 6 8-6" stroke={palette.brand} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" fill="none" />
                    </Svg>
                  </View>
                  <ThemedText variant="rowTitle" style={styles.grow}>
                    {invite.email}
                  </ThemedText>
                  {ended ? <Pill label={ended} tone={invite.expired ? 'warn' : 'grey'} /> : null}
                </View>
                {open ? (
                  <View style={styles.foot}>
                    <ThemedText variant="caption" style={[styles.grow, failedSend && styles.red]}>
                      {footing(invite)}
                    </ThemedText>
                    {owner ? (
                      <>
                        <Button title="Resend" accessibilityLabel={`Resend invite to ${invite.email}`} variant="secondary" compact onPress={() => setAsking({ kind: 'resend', invite })} style={styles.small} />
                        <Button title="Withdraw" accessibilityLabel={`Withdraw invite to ${invite.email}`} variant="ghost" compact onPress={() => setAsking({ kind: 'withdraw', invite })} style={styles.small} />
                      </>
                    ) : null}
                  </View>
                ) : null}
              </Moving>
            );
          })
        )}
      </View>
      {picked ? (
        <Sheet onClose={() => setPicked(null)}>
          <View style={styles.row}>
            <Initial name={displayName(picked.name)} />
            <View style={styles.grow}>
              <ThemedText variant="headline">{displayName(picked.name)}</ThemedText>
              {picked.username ? <ThemedText variant="caption">{`@${picked.username}`}</ThemedText> : null}
            </View>
          </View>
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
          danger={'danger' in question}
          fallback="That did not work. Please try again."
          onConfirm={question.run}
          onClose={() => setAsking(null)}
        />
      ) : null}
    </Screen>
  );
}

function Initial({ name, you }: { name: string; you?: boolean }) {
  return (
    <View style={[styles.mark, you && styles.mine]}>
      <ThemedText style={[styles.letter, you && styles.mineText]}>{name.charAt(0)}</ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { gap: 10 },
  heading: { fontFamily: fontFamily.headingSemiBold, fontSize: 13, color: palette.textMuted, marginTop: spacing.xs, marginHorizontal: spacing.xs },
  card: { ...floatingRow, borderRadius: radius.card },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64, paddingHorizontal: 14, paddingVertical: 10 },
  pressed: { backgroundColor: palette.surfacePressed },
  grow: { flex: 1, minWidth: 0 },
  way: { width: 16 },
  mark: { width: 38, height: 38, alignItems: 'center', justifyContent: 'center', borderRadius: radius.full, backgroundColor: palette.border },
  mine: { backgroundColor: palette.brand },
  letter: { fontFamily: fontFamily.headingBold, fontSize: 15, color: palette.brand },
  mineText: { color: palette.onBrand },
  foot: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 52, paddingHorizontal: 14, paddingVertical: 8, borderTopWidth: 1, borderTopColor: palette.surfacePressed },
  red: { color: palette.error },
  small: { minHeight: 32, borderRadius: radius.full, paddingHorizontal: 12 },
});
