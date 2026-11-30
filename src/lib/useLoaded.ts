import { useEffect, useRef, useState } from 'react';

/**
 * Reads once, and again after `subscribe` reports a change, `retry` is called or `key` changes. `data` is null until it
 * arrives; under a new `key` the old data stays until then.
 */
export function useLoaded<T>(load: () => Promise<T>, subscribe?: (listener: () => void) => () => void, key = '') {
  const [data, setData] = useState<T | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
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
      .then((found) => alive && ((shown.current = key), setData(() => found), setFailed(false)))
      // What was read under another key would pass for this one's.
      .catch(() => alive && (shown.current !== key && setData(null), setFailed(true)));
    return () => {
      alive = false;
    };
  }, [attempt, key]);

  useEffect(() => subscribe?.(() => setAttempt((n) => n + 1)), [subscribe]);

  return { data, failed, retry: () => setAttempt((n) => n + 1) };
}
