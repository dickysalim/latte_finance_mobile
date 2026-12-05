import { useEffect, useRef, useState } from 'react';

import { onCacheCleared } from '@/api/cache';

/** What screens saw last, by their `remember` name and key. Gone with the session or household. */
const seen = new Map<string, unknown>();
onCacheCleared(() => seen.clear());

/** The same data read again: kept as it was, so nothing is drawn again for it. */
function same(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  try {
    return JSON.stringify(a) === JSON.stringify(b);
  } catch {
    return false;
  }
}

/**
 * Reads once, and again after `subscribe` reports a change, `retry` is called or `key` changes. `data` is null until it
 * arrives; under a new `key` the old data stays until then.
 *
 * With `remember`, a screen opened again starts from what it showed last time and reads in the background, so it is
 * drawn whole at once instead of filling in while it slides in.
 */
export function useLoaded<T>(load: () => Promise<T>, subscribe?: (listener: () => void) => () => void, key = '', remember?: string) {
  const slot = remember === undefined ? undefined : `${remember}|${key}`;
  const [data, setData] = useState<T | null>(() => (slot !== undefined && seen.has(slot) ? (seen.get(slot) as T) : null));
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  // Moved to another key (another month) seen before: that is shown at once too.
  const [lastSlot, setLastSlot] = useState(slot);
  if (lastSlot !== slot) {
    setLastSlot(slot);
    if (slot !== undefined && seen.has(slot)) setData(seen.get(slot) as T);
  }
  // The latest `load`, so a new function on each render does not read again.
  const read = useRef(load);
  useEffect(() => {
    read.current = load;
  });

  const shown = useRef(key);

  useEffect(() => {
    let alive = true;
    read
      .current()
      .then((found) => {
        if (!alive) return;
        shown.current = key;
        if (slot !== undefined) seen.set(slot, found);
        setData((was) => (was !== null && same(was, found) ? was : found));
        setFailed(false);
      })
      // What was read under another key would pass for this one's.
      .catch(() => alive && (shown.current !== key && setData(null), setFailed(true)));
    return () => {
      alive = false;
    };
    // `slot` follows `key`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attempt, key]);

  useEffect(() => subscribe?.(() => setAttempt((n) => n + 1)), [subscribe]);

  return { data, failed, retry: () => setAttempt((n) => n + 1) };
}
