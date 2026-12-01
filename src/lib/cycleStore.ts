import { useSyncExternalStore } from 'react';

/**
 * The cycle every page with a cycle picker shows, so they stay on the same one. The first day of the month it starts
 * in; null is the current cycle, which then follows today. Kept in memory only: a new session starts on the current one.
 */
let picked: string | null = null;
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
const read = () => picked;

function set(next: string | null) {
  picked = next;
  listeners.forEach((l) => l());
}

export const pickCycle = (month: string, current: string) => set(month === current ? null : month);

export const resetCycle = () => set(null);

export const usePickedCycle = () => useSyncExternalStore(subscribe, read, read);

/** A month slider key ("2026-11") and the month it stands for ("2026-11-01"). */
export const cycleKey = (month: string) => `${Number(month.slice(0, 4))}-${Number(month.slice(5, 7))}`;
export const keyMonth = (key: string) => {
  const [year, month] = key.split('-');
  return `${year}-${month!.padStart(2, '0')}-01`;
};
