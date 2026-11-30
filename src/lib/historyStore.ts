import { useSyncExternalStore } from 'react';

import type { Transaction } from '@/api';
import { NO_FILTERS, type Filters } from './history';

/** What the Transactions tab and its filter page share. Kept in memory only. */
type State = {
  household: string | null;
  filters: Filters;
  search: string;
  /** The rows of the picked cycle, null until read. */
  rows: Transaction[] | null;
};

const empty: State = { household: null, filters: NO_FILTERS, search: '', rows: null };
let state = empty;
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
const read = () => state;

export function setHistory(next: Partial<State>): void {
  state = { ...state, ...next };
  listeners.forEach((l) => l());
}

/** Another household starts clean: its filters are not the last one's. */
export function useHouseholdHistory(household: string): void {
  if (state.household !== household) state = { ...empty, household };
}

export const resetHistory = () => setHistory(empty);

export const useHistory = () => useSyncExternalStore(subscribe, read, read);
