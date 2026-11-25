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
