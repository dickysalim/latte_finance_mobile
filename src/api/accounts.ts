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
};

export const listAccounts = () => authedPost<{ accounts: Account[] }>('/account-list').then((r) => r.accounts);

export type NewAccount = {
  name: string;
  type: AccountType;
  target_saving?: number;
  credit_limit?: number;
  bill_day?: number;
  opening_balance?: number;
};

const listeners = new Set<() => void>();

/** Lists call this to refresh when an account was added somewhere else. Returns the way to stop listening. */
export function onAccountsChanged(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export async function createAccount(input: NewAccount): Promise<string> {
  const { id } = await authedPost<{ id: string }>('/account-create', input);
  listeners.forEach((l) => l());
  return id;
}
