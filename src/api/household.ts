import { accountsChanged } from './accounts';
import { authedPost, replaceAccessToken } from './session';

export type Member = {
  user_id: string;
  /** Stored lowercase. Show it with displayName(). */
  name: string;
  username: string | null;
  is_owner: boolean;
  /** This household is the member's own: they cannot be removed from it. */
  is_home: boolean;
  joined_at: number;
};

export type SentInvite = {
  invite_id: string;
  email: string;
  status: 'open' | 'accepted' | 'rejected' | 'cancelled';
  expired: boolean;
  invited_by_name: string;
  created_at: number;
};

export type ReceivedInvite = { invite_id: string; household_id: string; invited_by_name: string; created_at: number };

export const listMembers = () => authedPost<{ members: Member[] }>('/household-members').then((r) => r.members);
export const listSentInvites = () => authedPost<{ invites: SentInvite[] }>('/invites-sent').then((r) => r.invites);
export const listInvites = () => authedPost<{ invites: ReceivedInvite[] }>('/invites').then((r) => r.invites);

const listeners = new Set<() => void>();

/** The member page reads again after an invite is sent. Returns the way to stop listening. */
export function onInvitesChanged(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Owner only. `email_sent` is false when the invite was saved but the email did not leave. */
export async function createInvite(email: string) {
  const reply = await authedPost<{ id: string; email_sent: boolean }>('/invite-create', { email });
  listeners.forEach((l) => l());
  return reply;
}
/** A new link by email; the old one stops working. Owner only. */
export const resendInvite = (invite_id: string) => authedPost<{ id: string; email_sent: boolean }>('/invite-resend', { invite_id });
export const cancelInvite = (invite_id: string) => authedPost('/invite-cancel', { invite_id });
export const rejectInvite = (invite_id: string) => authedPost('/reject-invite', { invite_id });
export const makeOwner = (user_id: string) => authedPost('/make-owner', { user_id });
export const removeMember = (user_id: string) => authedPost('/remove-member', { user_id });

/** Accepting and leaving move the user to another household: take its token and read the lists again. */
async function move(path: string, body: Record<string, unknown> = {}): Promise<void> {
  const { access_token } = await authedPost<{ access_token: string }>(path, body);
  replaceAccessToken(access_token);
  accountsChanged();
}

export const acceptInvite = (invite_id: string) => move('/accept-invite', { invite_id });
export const leaveHousehold = () => move('/leave-household');
