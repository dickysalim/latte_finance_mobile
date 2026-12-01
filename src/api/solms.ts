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
  category?: string;
  /** The category's emoji and the colour of its circle. Cards proposed earlier have none. */
  icon?: string;
  color?: string;
  installment_term?: number;
  items?: { name: string; amount: number; category: string; icon?: string; color?: string }[];
};

export async function askSolms(message: string, imageId?: string): Promise<{ reply: string; proposals?: SolmsProposal[] }> {
  return authedPost('/solms-chat', imageId ? { message, image_id: imageId } : { message });
}

/** `reply` is what Solms says now that it is saved. */
export async function confirmProposal(id: string): Promise<{ reply?: string }> {
  try {
    return await authedPost('/solms-confirm', { id });
  } finally {
    // Money is saved on the server, even when the answer is lost: screens read again.
    accountsChanged();
  }
}

export type SolmsMessage = { id: number; from: 'me' | 'solms'; text: string; proposals?: SolmsProposal[] };

/** One page of the person's past chat, oldest first. `before` is the oldest id already shown. */
export function solmsHistory(before?: number): Promise<{ messages: SolmsMessage[]; more: boolean }> {
  return authedPost('/solms-history', before === undefined ? {} : { before });
}

/** Sends a JPEG on this device (a file or blob address) and returns the id to give with the message. */
export async function uploadSolmsPhoto(uri: string): Promise<string> {
  const file = await (await fetch(uri)).blob();
  const { image_id } = await authedPost<{ image_id: string }>('/solms-image', file);
  return image_id;
}
