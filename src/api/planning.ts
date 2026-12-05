import { accountsChanged } from './accounts';
import { invalidate, shared, type Tag } from './cache';
import { authedPost } from './session';

/** Recurring bills and income, loans, credit card bills and budgets. */

type Target = { category_name: string; category_icon: string; color: string; account_name: string };

export type Recurring = Target & {
  id: string;
  name: string;
  description: string;
  kind: 'expense' | 'income';
  /** 0 means the amount varies. */
  amount: number;
  recurring_day: number;
  category_id: string;
  account_id: string;
  auto_settle: boolean;
  start_date: string;
  /** null: it has no last day. */
  end_date: string | null;
  due_date: string;
  /** For an income: received. */
  paid: boolean;
  state: 'active' | 'upcoming' | 'ended';
  /** Active, unpaid and past its due date. */
  overdue: boolean;
  /** How often it was paid or received here, and on average how much (whole rupiah). */
  payment_count?: number;
  average_amount?: number | null;
};

export type RecurringInput = Pick<Recurring, 'name' | 'description' | 'recurring_day' | 'amount' | 'category_id' | 'account_id' | 'auto_settle' | 'start_date' | 'end_date'>;

export type Loan = Target & {
  id: string;
  name: string;
  category_id: string;
  account_id: string;
  interest_rate: number;
  monthly_payment_amount: number;
  total_terms: number;
  terms_paid_offset: number;
  start_date: string;
  terms_paid: number;
  terms_left: number;
  payment_day: number;
  finish_date: string;
  /** What was paid so far. Terms paid before it was added count at the monthly payment. */
  paid_amount: number;
  /** The oldest unpaid term's due date. */
  due_date: string;
  /** The payment day within the cycle asked about. */
  cycle_due: string;
  /** A payment is dated in this cycle. */
  paid: boolean;
  terms_missed: number;
};

export type LoanInput = Pick<
  Loan,
  'name' | 'category_id' | 'account_id' | 'interest_rate' | 'monthly_payment_amount' | 'total_terms' | 'terms_paid_offset' | 'payment_day'
> & {
  /** The payment date of the next unpaid term. */
  next_due?: string;
};

export type CardBill = {
  id: string;
  account_id: string;
  account_name: string;
  date: string;
  amount: number;
  minimum_payment: number;
  paid: number;
  remaining: number;
  settled: boolean;
  /** The account that last paid a bill of this card. */
  last_paid_from?: string | null;
};

export type CardBillInput = Pick<CardBill, 'account_id' | 'date' | 'amount' | 'minimum_payment'>;

export type Budget = {
  id: string;
  category_id: string | null;
  group_id: string | null;
  period_type: 'monthly_cycle' | 'date_range';
  start_date: string;
  end_date: string | null;
  amount: number;
  paid_offset: number;
  /** Where the budget stands against the cycle, or its date range. */
  state: 'upcoming' | 'active' | 'ended';
  target_name: string;
  target_icon: string;
  color: string;
  /** The amount of the cycle counted here: `amount`, unless that cycle has its own. */
  cycle_amount: number;
  /** That cycle was given its own amount. */
  adjusted: boolean;
  spent: number;
  remaining: number;
};

/** One cycle of a budget. On a date range, `amount` is that of the whole range. */
export type BudgetMonth = {
  /** The first day of the month the cycle starts in. */
  cycle_month: string;
  start: string;
  end: string;
  current: boolean;
  amount: number;
  adjusted: boolean;
  spent: number;
};

export type BudgetInput = {
  category_id?: string;
  group_id?: string;
  period_type: Budget['period_type'];
  start_date: string;
  /** Null on a monthly budget: it repeats until it is given one. */
  end_date?: string | null;
  amount: number;
  paid_offset?: number;
};

/** Money lent to someone, or borrowed from someone. */
export type LendBorrow = {
  id: string;
  direction: 'lend' | 'borrow';
  /** What it was for. */
  name: string;
  person_name: string;
  description: string;
  amount: number;
  date: string;
  due_date: string | null;
  /** Paid back before it was added here. */
  paid_offset: number;
  account_id: string;
  account_name: string;
  /** Set when written off. */
  closed_date: string | null;
  /** Everything paid back, the offset included. */
  paid: number;
  remaining: number;
  state: 'open' | 'settled' | 'written_off';
  overdue: boolean;
  /** The money itself moved the account balance when it was added. */
  recorded: boolean;
  /** The first transaction is left out of profit and loss. */
  exclude_from_pnl: boolean;
  /** Paid back here, newest first. */
  payments: { id: string; date: string; amount: number; account_name: string }[];
};

export type LendBorrowInput = Pick<LendBorrow, 'name' | 'person_name' | 'description' | 'amount' | 'date' | 'due_date' | 'paid_offset' | 'account_id' | 'exclude_from_pnl'>;

const listeners = new Set<() => void>();
const changed = () => {
  invalidate('planning');
  listeners.forEach((l) => l());
};

/** Planned things change with their own edits, with money moving (payments, transactions) and with categories. */
const PLAN: Tag[] = ['planning', 'accounts', 'categories'];

/** The planning pages call this to read again after a change. Returns the way to stop listening. */
export function onPlanningChanged(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

async function change(path: string, body: Record<string, unknown>): Promise<void> {
  await authedPost(path, body);
  changed();
}

/** A payment also moves account balances, and so can other changes to money. */
async function pay(path: string, body: Record<string, unknown>): Promise<void> {
  await change(path, body);
  accountsChanged();
}

/** With `date`, `paid`, `due_date` and `state` are those of the cycle holding it. */
export const listRecurring = (date?: string) =>
  shared(`recurring:${date ?? ''}`, PLAN, () => authedPost<{ recurring: Recurring[] }>('/recurring-list', date ? { date } : undefined).then((r) => r.recurring));
export const createRecurring = (input: RecurringInput) => change('/recurring-create', input);
export const updateRecurring = (id: string, input: RecurringInput) => change('/recurring-update', { id, ...input });
export const deleteRecurring = (id: string) => change('/recurring-delete', { id });
export const payRecurring = (id: string, input: { amount: number; date: string; account_id: string }) => pay('/recurring-pay', { id, ...input });

/** With `date`, `paid` and `cycle_due` are those of the cycle holding it. */
export const listLoans = (date?: string) => shared(`loans:${date ?? ''}`, PLAN, () => authedPost<{ loans: Loan[] }>('/loan-list', date ? { date } : undefined).then((r) => r.loans));
export const createLoan = (input: LoanInput) => change('/loan-create', input);
export const updateLoan = (id: string, input: LoanInput) => change('/loan-update', { id, ...input });
export const deleteLoan = (id: string) => change('/loan-delete', { id });
export const payLoan = (loan_id: string, input: { amount: number; date: string; account_id: string }) => pay('/loan-pay', { loan_id, ...input });

export const listCardBills = () => shared('cc-bills', PLAN, () => authedPost<{ bills: CardBill[] }>('/cc-bill-list').then((r) => r.bills));
export const createCardBill = (input: CardBillInput) => change('/cc-bill-create', input);
export const updateCardBill = (id: string, input: CardBillInput) => change('/cc-bill-update', { id, ...input });
export const deleteCardBill = (id: string) => change('/cc-bill-delete', { id });
export const payCardBill = (bill_id: string, input: { from_account_id: string; amount: number; date: string }) =>
  pay('/cc-bill-pay', { bill_id, ...input });

/** As of `date`: monthly budgets count the cycle holding it. Today when left out. */
export const listBudgets = (date?: string) => shared(`budgets:${date ?? ''}`, PLAN, () => authedPost<{ budgets: Budget[] }>('/budget-list', date ? { date } : undefined).then((r) => r.budgets));
export const createBudget = (input: BudgetInput) => change('/budget-create', input);
export const updateBudget = (id: string, input: Partial<BudgetInput>) => change('/budget-update', { id, ...input });
export const deleteBudget = (id: string) => change('/budget-delete', { id });
/** Newest cycle first. */
export const budgetHistory = (id: string) => authedPost<{ months: BudgetMonth[] }>('/budget-history', { id }).then((r) => r.months);
/** Sets the current cycle's amount only; null goes back to the budget's own. */
export const adjustBudget = (id: string, amount: number | null) => change('/budget-adjust', { id, amount });

export const listLendBorrow = () => shared('lend-borrow', PLAN, () => authedPost<{ records: LendBorrow[] }>('/lend-borrow-list').then((r) => r.records));
export const createLendBorrow = (input: LendBorrowInput & { direction: LendBorrow['direction']; record_transaction: boolean }) =>
  pay('/lend-borrow-create', input);
export const updateLendBorrow = (id: string, input: LendBorrowInput) => pay('/lend-borrow-update', { id, ...input });
export const deleteLendBorrow = (id: string) => pay('/lend-borrow-delete', { id });
export const payLendBorrow = (id: string, input: { amount: number; date: string; account_id: string; exclude_from_pnl: boolean }) => pay('/lend-borrow-pay', { id, ...input });
export const writeOffLendBorrow = (id: string) => change('/lend-borrow-write-off', { id });
export const reopenLendBorrow = (id: string) => change('/lend-borrow-reopen', { id });
