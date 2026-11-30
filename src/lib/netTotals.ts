import type { Account } from '@/api';

/**
 * Net balance is bank money minus what the credit cards owe (a card's balance is already negative).
 * Net worth adds the savings.
 */
export function netTotals(accounts: Account[]) {
  const sum = (list: Account[]) => list.reduce((total, a) => total + Math.round(a.balance * 100), 0) / 100;
  const active = accounts.filter((a) => a.is_active);
  return {
    net_balance: sum(active.filter((a) => a.type !== 'saving_account')),
    net_worth: sum(active),
  };
}
