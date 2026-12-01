import { authedPost } from './session';

export const SOLMS_MESSAGE_MAX = 2000;

export async function askSolms(message: string): Promise<string> {
  const { reply } = await authedPost<{ reply: string }>('/solms-chat', { message });
  return reply;
}
