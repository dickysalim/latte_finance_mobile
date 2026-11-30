import type { Transaction } from '@/api';

/** What each type is called on the screens of one transaction. */
export const KINDS: Record<Transaction['type'], string> = {
  expense: 'Expense',
  income: 'Income',
  transfer_out: 'Transfer',
  transfer_in: 'Transfer',
  adjust_up: 'Balance adjustment (up)',
  adjust_down: 'Balance adjustment (down)',
  debt_in: 'Lend & Borrow (money in)',
  debt_out: 'Lend & Borrow (money out)',
};
