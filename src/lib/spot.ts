import { useEffect, useState } from 'react';

let waiting: string | null = null;
const listeners = new Set<(spot: string) => void>();
/** How long a spot stays lit. */
const LIT = 1400;

/** Points the page being returned to at something, such as the row just saved. */
export function pointAt(spot: string) {
  waiting = spot;
  listeners.forEach((l) => l(spot));
}

/** What the page is pointed at, for a moment, or null. A page that opens later finds it too. */
export function useSpot() {
  const [spot, setSpot] = useState<string | null>(() => waiting);
  useEffect(() => {
    listeners.add(setSpot);
    return () => {
      listeners.delete(setSpot);
    };
  }, []);
  useEffect(() => {
    if (!spot) return;
    const off = setTimeout(() => {
      waiting = null;
      setSpot(null);
    }, LIT);
    return () => clearTimeout(off);
  }, [spot]);
  return spot;
}
