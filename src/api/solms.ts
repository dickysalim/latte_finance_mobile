import { accountsChanged } from './accounts';
import { authedPost } from './session';

export const SOLMS_MESSAGE_MAX = 2000;

export async function askSolms(message: string, imageId?: string): Promise<string> {
  try {
    const { reply } = await authedPost<{ reply: string }>('/solms-chat', imageId ? { message, image_id: imageId } : { message });
    return reply;
  } finally {
    // Solms saves money on the server, even when the reply is lost: screens read again.
    accountsChanged();
  }
}

export type SolmsMessage = { id: number; from: 'me' | 'solms'; text: string };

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
