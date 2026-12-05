/**
 * Reads shared by every screen. The same list asked for by several screens at once is one request; asked for again
 * soon after, it is answered at once. A change to the data (the change events in each api file) makes it stale, so
 * the next read goes to the server; a new session or household starts empty.
 *
 * Screens also keep what they showed last (lib/useLoaded), so one opened again draws at once and reads in the
 * background instead of starting blank.
 */

/** Data are tagged with what can change them. */
export type Tag = 'accounts' | 'planning' | 'categories' | 'setting';

type Entry = { value?: unknown; has: boolean; at: number; tags: Tag[]; inflight?: Promise<unknown> };

/** A read stays good this long with no change heard: other members of the household change things too. */
const FRESH_MS = 20_000;

const entries = new Map<string, Entry>();
const cleared = new Set<() => void>();
/** Bumped by a clear: a request sent before it must not fill the new session. */
let generation = 0;

/** The value under `key`, read through `load` when it is missing or stale. */
export function shared<T>(key: string, tags: Tag[], load: () => Promise<T>): Promise<T> {
  const found = entries.get(key);
  // Waiting on a bigger read (expect) that may come back without this part: then it is read on its own.
  if (found?.inflight) return found.inflight.then((value) => (value === MISSING ? shared(key, tags, load) : (value as T)));
  if (found?.has && Date.now() - found.at < FRESH_MS) return Promise.resolve(found.value as T);
  const entry: Entry = found ?? { has: false, at: 0, tags };
  entries.set(key, entry);
  const born = generation;
  const request = load().then(
    (value) => {
      if (born === generation && entry.inflight === request) {
        entry.value = value;
        entry.has = true;
        entry.at = Date.now();
        entry.inflight = undefined;
      }
      return value;
    },
    (error: unknown) => {
      if (entry.inflight === request) entry.inflight = undefined;
      throw error;
    },
  );
  entry.inflight = request;
  return request;
}

/** Stands for a part a bigger read came back without. */
const MISSING = Symbol('missing');

/**
 * A bigger request whose answer holds `key` (undefined: it does not): reads of it meanwhile wait for that answer
 * instead of asking again. A key already read and still fresh is left as it is.
 */
export function expect(key: string, tags: Tag[], answer: Promise<unknown>): void {
  const found = entries.get(key);
  if (found?.inflight || (found?.has && Date.now() - found.at < FRESH_MS)) return;
  const entry: Entry = found ?? { has: false, at: 0, tags };
  entries.set(key, entry);
  const born = generation;
  const request: Promise<unknown> = answer.then(
    (value) => {
      if (entry.inflight !== request) return value === undefined ? MISSING : value;
      entry.inflight = undefined;
      if (value === undefined) return MISSING;
      if (born === generation) {
        entry.value = value;
        entry.has = true;
        entry.at = Date.now();
      }
      return value;
    },
    () => {
      if (entry.inflight === request) entry.inflight = undefined;
      return MISSING;
    },
  );
  entry.inflight = request;
}

/** Data under any of `tags` changed: the next read goes to the server, and one already on its way is not used. */
export function invalidate(...tags: Tag[]): void {
  for (const entry of entries.values()) {
    if (!entry.tags.some((t) => tags.includes(t))) continue;
    entry.at = 0;
    entry.inflight = undefined;
  }
}

/** A new session or household: nothing read before belongs to it. */
export function clearCache(): void {
  generation++;
  entries.clear();
  cleared.forEach((l) => l());
}

/** Told when everything is cleared. Returns the way to stop. */
export function onCacheCleared(listener: () => void): () => void {
  cleared.add(listener);
  return () => cleared.delete(listener);
}
