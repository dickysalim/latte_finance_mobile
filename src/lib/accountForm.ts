import type { AccountType } from '@/api';

export type AccountField = 'name' | 'target_saving' | 'credit_limit' | 'bill_day' | 'opening_balance';

/** What is wrong in the facts that adding and editing an account both ask. */
export function accountProblems(type: AccountType, values: { name: string; credit_limit: string; bill_day: string }) {
  const found: Partial<Record<AccountField, string>> = {};
  const name = values.name.trim();
  if (name.length < 1 || name.length > 60) found.name = 'Name must be 1 to 60 characters';
  if (type === 'credit_card') {
    if (!(Number(values.credit_limit) > 0)) found.credit_limit = 'Enter the card limit';
    if (Number(values.bill_day) > 31) found.bill_day = 'Bill day is 1 to 31, or leave empty if unknown';
  }
  return found;
}
