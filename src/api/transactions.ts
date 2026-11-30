import { accountsChanged } from './accounts';
import { authedPost } from './session';

export type Entry = {
  date: string;
  name: string;
  description: string;
  /** Whole rupiah and cents, more than 0. */
  amount: number;
};

export type NewTransaction = Entry & {
  type: 'expense' | 'income';
  category_id: string;
  account_id: string;
  installment_term: number;
  flagged: boolean;
  exclude_from_pnl: boolean;
};

export type NewTransfer = Entry & { from_account_id: string; to_account_id: string };

export type Transaction = Entry & {
  id: string;
  type: 'expense' | 'income' | 'transfer_out' | 'transfer_in' | 'adjust_up' | 'adjust_down' | 'debt_in' | 'debt_out';
  category_name: string | null;
  category_icon: string | null;
  group_color: string | null;
  account_id: string;
  account_name: string;
  /** The other side of a transfer. */
  other_account_name: string | null;
};

export async function createTransaction(input: NewTransaction): Promise<void> {
  await authedPost('/transaction-create', input);
  accountsChanged();
}

export async function createTransfer(input: NewTransfer): Promise<void> {
  await authedPost('/transfer-create', input);
  accountsChanged();
}

/** Newest first. A transfer is one line. */
export const listTransactions = (limit: number) =>
  authedPost<{ transactions: Transaction[] }>('/transaction-list', { limit }).then((r) => r.transactions);
