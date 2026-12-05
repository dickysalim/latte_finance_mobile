import type { AccountIconKey } from '@/lib/accountIcons';
import { accountsChanged } from './accounts';
import { authedPost } from './session';

export const SOLMS_MESSAGE_MAX = 2000;

/** A money record Solms proposes. Only confirming saves it; replying instead closes it. */
export type SolmsProposal = {
  id: string;
  status: 'pending' | 'confirmed' | 'revised' | 'cancelled';
  type: 'expense' | 'income' | 'transfer';
  title: string;
  date: string;
  amount: number;
  account: string;
  to_account?: string;
  account_icon?: AccountIconKey;
  to_account_icon?: AccountIconKey;
  /** What is saved or paid. Cards proposed earlier do not say. */
  kind?: 'transaction' | 'transfer' | 'receipt' | 'recurring' | 'loan' | 'cc_bill' | 'edit';
  /** A change to a saved record: as it is, and as it would become. */
  edit?: SolmsEdit;
  category?: string;
  /** The group the category is in. */
  group?: string;
  description?: string;
  /** A receipt's id: the one expected while waiting, the real one once saved. */
  receipt_id?: string;
  /** Where the thing being paid stood when Solms proposed it. */
  plan?: SolmsPlan;
  /** The category's emoji and the colour of its circle. Cards proposed earlier have none. */
  icon?: string;
  color?: string;
  installment_term?: number;
  /** Set by the app only: what differs from the card this one replaced, to be pointed out as it arrives. */
  flagged?: ('title' | 'amount' | 'category' | 'account')[];
  items?: { name: string; amount: number; category: string; group?: string; description?: string; icon?: string; color?: string }[];
};

/** One side of a change card. */
export type SolmsVersion = Pick<SolmsProposal, 'type' | 'title' | 'date' | 'amount' | 'account' | 'account_icon' | 'to_account' | 'to_account_icon' | 'category' | 'icon' | 'color' | 'description' | 'installment_term'> & { item_count?: number };
/** A receipt item that changes, comes (no `before`) or goes (no `after`). */
export type SolmsLine = { before?: { name: string; amount: number; category: string }; after?: { name: string; amount: number; category: string } };
export type SolmsEdit = { was: SolmsVersion; now: SolmsVersion; changed: string[]; lines?: SolmsLine[]; ref?: 'recurring' | 'loan' | 'cc_bill'; receipt_id?: string };

/** A recurring item's cycle, a loan's term, or a card bill's statement. */
export type SolmsPlan = {
  due: string;
  month?: string;
  next?: string;
  usual?: number;
  varies?: boolean;
  term?: number;
  terms?: number;
  monthly?: number;
  missed?: number;
  statement?: string;
  bill?: number;
  minimum?: number;
  paid?: number;
};

/** `mood` is the face King Sol makes while saying the reply. */
export type SolmsAnswer = {
  reply: string;
  mood?: string;
  /** What became of the cards that were waiting; left out when they still wait. */
  closed?: 'revised' | 'cancelled';
  proposals?: SolmsProposal[];
};

export async function askSolms(message: string, imageId?: string): Promise<SolmsAnswer> {
  return authedPost('/solms-chat', imageId ? { message, image_id: imageId } : { message });
}

/** King Sol's hello when the chat opens, in the way this person talks. */
export const greetSolms = () => authedPost<SolmsAnswer>('/solms-greet', {});

/** `reply` is what Solms says now that it is saved. `said` is what was typed, when that confirmed it. */
export async function confirmProposal(id: string, said?: string): Promise<{ reply?: string; receipt_id?: string }> {
  try {
    return await authedPost('/solms-confirm', said ? { id, said } : { id });
  } finally {
    // Money is saved on the server, even when the answer is lost: screens read again.
    accountsChanged();
  }
}

/** Closes a waiting card without saving it. */
export const cancelProposal = (id: string, said?: string) => authedPost<{ reply: string }>('/solms-cancel', said ? { id, said } : { id });

/** Turns a waiting transfer around and gives the card as it now is. */
export const swapProposal = (id: string) => authedPost<{ proposal: SolmsProposal }>('/solms-swap', { id }).then((r) => r.proposal);

export type SolmsMessage = { id: number; from: 'me' | 'solms'; text: string; image_id?: string; proposals?: SolmsProposal[] };

/** One page of the person's past chat, oldest first. `before` is the oldest id already shown. */
export function solmsHistory(before?: number): Promise<{ messages: SolmsMessage[]; more: boolean }> {
  return authedPost('/solms-history', before === undefined ? {} : { before });
}

/** A photo sent before, as an address an Image can show. Only the person's own. */
export const solmsPhoto = (imageId: string) => authedPost<{ photo: string }>('/solms-photo', { image_id: imageId }).then((r) => r.photo);

/** Sends a JPEG on this device (a file or blob address) and returns the id to give with the message. */
export async function uploadSolmsPhoto(uri: string): Promise<string> {
  const file = await (await fetch(uri)).blob();
  const { image_id } = await authedPost<{ image_id: string }>('/solms-image', file);
  return image_id;
}
