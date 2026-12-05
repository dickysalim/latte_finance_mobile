import { useState } from 'react';

/** The fields of a page edited in place: what is typed, what differs from the saved values, and the way back to them. */
export function useDraft<D extends Record<string, unknown>>(saved: D) {
  const [draft, setDraft] = useState(saved);
  const changed = (key: keyof D) => draft[key] !== saved[key];
  return {
    draft,
    changed,
    dirty: (Object.keys(saved) as (keyof D)[]).some(changed),
    set:
      <K extends keyof D>(key: K) =>
      (value: D[K]) =>
        setDraft((d) => ({ ...d, [key]: value })),
    reset: () => setDraft(saved),
  };
}
