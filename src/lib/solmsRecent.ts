import { solmsHistory, solmsPhoto, type SolmsMessage } from '@/api';
import { onCacheCleared } from '@/api/cache';

/**
 * The newest page of the chat, read as the app opens and kept between openings (in memory only), so the chat is drawn
 * with its bubbles as it slides in. Every opening still reads it again.
 */
type Page = { messages: SolmsMessage[]; more: boolean };

let kept: Page | undefined;
let reading: Promise<Page> | undefined;

/** Photos already fetched, by id: a photo never changes. */
const photos = new Map<string, string>();

// A new session or household: that chat is someone else's.
onCacheCleared(() => {
  kept = undefined;
  reading = undefined;
  photos.clear();
});

export const keptPhoto = (id: string) => photos.get(id);

export async function readPhoto(id: string): Promise<string> {
  const found = photos.get(id) ?? (await solmsPhoto(id));
  photos.set(id, found);
  return found;
}

/** What the last read brought, if any. */
export const keptSolms = () => kept;

/** Reads the newest page. One request at a time. */
export function readSolms(): Promise<Page> {
  if (reading) return reading;
  const request: Promise<Page> = solmsHistory().then(
    (page) => {
      if (reading === request) {
        kept = page;
        reading = undefined;
      }
      return page;
    },
    (error: unknown) => {
      if (reading === request) reading = undefined;
      throw error;
    },
  );
  reading = request;
  return request;
}

/** Something was said or decided: reads again for the next opening. A read already on its way may miss it. */
export function solmsChanged(): void {
  reading = undefined;
  // The next opening reads again anyway.
  readSolms().catch(() => {});
}
