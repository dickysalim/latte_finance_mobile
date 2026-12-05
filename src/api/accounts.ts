import type { AccountIconKey } from '@/lib/accountIcons';
import { invalidate, shared } from './cache';
import { authedPost } from './session';

export type AccountType = 'bank_account' | 'saving_account' | 'credit_card';

export type Account = {
  id: string;
  name: string;
  type: AccountType;
  target_saving: number | null;
  credit_limit: number | null;
  /** 0 means the bill day is unknown. */
  bill_day: number | null;
  /** Whole rupiah. A credit card shows what is owed as a negative balance. */
  balance: number;
  is_active: boolean;
  /** The picked icon, or the default for the type. */
  icon: AccountIconKey;
};

export const listAccounts = () => shared('accounts', ['accounts'], () => authedPost<{ accounts: Account[] }>('/account-list').then((r) => r.accounts));

/** What the active accounts gained (or lost, below 0) on one date, savings apart. */
export type BalanceChange = { date: string; saving: boolean; change: number };

/** Each date's changes from `from` on. Opening balances are not changes. */
export const listBalanceChanges = (from: string) =>
  shared(`changes:${from}`, ['accounts'], () => authedPost<{ changes: BalanceChange[] }>('/account-changes', { from }).then((r) => r.changes));

export type NewAccount = {
  name: string;
  type: AccountType;
  target_saving?: number;
  credit_limit?: number;
  bill_day?: number;
  opening_balance?: number;
  icon?: AccountIconKey;
};

const listeners = new Set<() => void>();
const changed = () => {
  // Shared reads go stale first, so the lists that read again get the new figures.
  invalidate('accounts');
  listeners.forEach((l) => l());
};

/** A payment made elsewhere moves balances: this tells the account lists. */
export const accountsChanged = changed;

/** Lists call this to refresh when an account was added or changed somewhere else. Returns the way to stop listening. */
export function onAccountsChanged(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export async function createAccount(input: NewAccount): Promise<string> {
  const { id } = await authedPost<{ id: string }>('/account-create', input);
  changed();
  return id;
}

export type AccountUpdate = Partial<Pick<NewAccount, 'name' | 'icon' | 'target_saving' | 'credit_limit' | 'bill_day'>>;

export async function updateAccount(id: string, changes: AccountUpdate): Promise<void> {
  await authedPost('/account-update', { id, ...changes });
  changed();
}

/** The account leaves the lists; what was recorded on it stays. */
export async function deleteAccount(id: string): Promise<void> {
  await authedPost('/account-delete', { id });
  changed();
}

/** Moves a balance by `delta` rupiah. The date is today in the household's time zone. */
export async function adjustBalance(
  account_id: string,
  delta: number,
  timezone: string,
  options: { name?: string; description?: string; category_id?: string; exclude_from_pnl?: boolean } = {},
): Promise<void> {
  const date = new Intl.DateTimeFormat('en-CA', { timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  await authedPost('/adjust-create', { account_id, date, amount: Math.abs(delta), direction: delta > 0 ? 'up' : 'down', ...options });
  changed();
}
