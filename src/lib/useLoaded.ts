import { useEffect, useRef, useState } from 'react';

/** Reads once, and again after `subscribe` reports a change or `retry` is called. `data` is null until it arrives. */
export function useLoaded<T>(load: () => Promise<T>, subscribe?: (listener: () => void) => () => void) {
  const [data, setData] = useState<T | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  // The latest `load`, so a new function on each render does not read again.
  const read = useRef(load);
  useEffect(() => {
    read.current = load;
  });

  useEffect(() => {
    let alive = true;
    read
      .current()
      .then((found) => alive && (setData(() => found), setFailed(false)))
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
    };
  }, [attempt]);

  useEffect(() => subscribe?.(() => setAttempt((n) => n + 1)), [subscribe]);

  return { data, failed, retry: () => setAttempt((n) => n + 1) };
}
