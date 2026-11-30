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
  other_account_id: string | null;
  category_id: string | null;
  group_id: string | null;
  group_name: string | null;
  group_icon: string | null;
  created_by: string;
  /** Months, 0 when not an installment. */
  installment_term: number;
  flagged: boolean;
  exclude_from_pnl: boolean;
};

export async function createTransaction(input: NewTransaction): Promise<void> {
  await authedPost('/transaction-create', input);
  accountsChanged();
}

export async function createTransfer(input: NewTransfer): Promise<void> {
  await authedPost('/transfer-create', input);
  accountsChanged();
}

type Page = { transactions: Transaction[]; total: number };
const PAGE = 100;
const page = (body: Record<string, unknown>) => authedPost<Page>('/transaction-list', body);

/** The latest `limit` transactions, newest first, read a page at a time, only those within `span` when given. A transfer is one line. */
export async function listTransactions(limit: number, span?: { from: string; to: string }): Promise<Transaction[]> {
  const all: Transaction[] = [];
  for (;;) {
    const { transactions } = await page({ ...span, limit: Math.min(PAGE, limit - all.length), offset: all.length });
    all.push(...transactions);
    if (all.length >= limit || transactions.length === 0) return all;
  }
}

/** Every transaction from `from` to `to`, newest first, read a page at a time. */
export async function listTransactionsBetween(from: string, to: string): Promise<Transaction[]> {
  const all: Transaction[] = [];
  for (;;) {
    const { transactions, total } = await page({ from, to, limit: PAGE, offset: all.length });
    all.push(...transactions);
    if (all.length >= total || transactions.length === 0) return all;
  }
}

/** The dates of the first and the latest transaction, or null when there is none. */
export async function transactionSpan(): Promise<{ first: string; last: string } | null> {
  const newest = await page({ limit: 1 });
  if (!newest.total) return null;
  const oldest = await page({ limit: 1, offset: newest.total - 1 });
  return { first: oldest.transactions[0]!.date, last: newest.transactions[0]!.date };
}
