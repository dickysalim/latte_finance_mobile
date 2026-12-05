import { useEffect, useState } from 'react';

const listeners = new Set<(words: string) => void>();
/** How long a passing message stays. */
export const STAY = 2000;

/** Says something short on whichever page is listening, such as the one a form returns to. */
export const flash = (words: string) => listeners.forEach((l) => l(words));

/** The passing message on show, or ''. */
export function useFlash() {
  const [words, setWords] = useState('');
  useEffect(() => {
    listeners.add(setWords);
    return () => {
      listeners.delete(setWords);
    };
  }, []);
  useEffect(() => {
    if (!words) return;
    const gone = setTimeout(() => setWords(''), STAY);
    return () => clearTimeout(gone);
  }, [words]);
  return words;
}
