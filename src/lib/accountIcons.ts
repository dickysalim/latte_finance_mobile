import type { AccountType } from '@/api/accounts';

/** The icons an account can carry. Keep the keys in step with latte_finance_worker/src/lib/icons.ts. */
export const ACCOUNT_ICONS = [
  { key: 'cash', label: 'Cash' },
  { key: 'card', label: 'Card' },
  { key: 'coins', label: 'Coins' },
  { key: 'money_bag', label: 'Bag of money' },
  { key: 'dollar', label: 'Dollar sign' },
  { key: 'wallet', label: 'Wallet' },
  { key: 'bank', label: 'Bank' },
  { key: 'piggy', label: 'Piggy bank' },
  { key: 'safe', label: 'Safe' },
  { key: 'phone', label: 'Phone wallet' },
  { key: 'chart', label: 'Investment' },
  { key: 'gold', label: 'Gold' },
  { key: 'shield', label: 'Emergency fund' },
  { key: 'house', label: 'House' },
  { key: 'car', label: 'Car' },
  { key: 'plane', label: 'Travel' },
  { key: 'education', label: 'Education' },
  { key: 'briefcase', label: 'Business' },
  { key: 'gift', label: 'Gift' },
  { key: 'cart', label: 'Shopping' },
] as const;

export type AccountIconKey = (typeof ACCOUNT_ICONS)[number]['key'];

export const DEFAULT_ICON: Record<AccountType, AccountIconKey> = { bank_account: 'cash', credit_card: 'card', saving_account: 'money_bag' };
