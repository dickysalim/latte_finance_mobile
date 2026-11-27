import type { Account } from '@/api';
import { formatRupiah, roundMoney } from './money';

/** From this share of the limit a card counts as close to it. */
const NEAR = 0.8;

/** What a credit card owes. */
export const owed = (a: Account) => Math.max(0, -a.balance);

/**
 * Where a credit card stands against its limit, after spending `extra` more.
 * Going over is allowed: this only says how loudly to warn.
 */
export function cardLimit(a: Account, extra = 0) {
  const limit = a.credit_limit ?? 0;
  const used = roundMoney(owed(a) + extra);
  const level = a.type !== 'credit_card' || limit <= 0 ? 'ok' : used > limit ? 'over' : used >= limit * NEAR ? 'near' : 'ok';
  return { limit, used, level: level as 'ok' | 'near' | 'over', excess: roundMoney(Math.max(0, used - limit)) };
}

/** The warning for spending `amount` on this account, or null when there is nothing to say. */
export function spendWarning(a: Account | undefined, amount: number) {
  if (!a || !(amount > 0)) return null;
  const { level, used, limit, excess } = cardLimit(a, amount);
  if (level === 'ok') return null;
  const message =
    level === 'over'
      ? `Over the limit! This takes ${a.name} ${formatRupiah(excess)} past its limit of ${formatRupiah(limit)}.`
      : `This brings ${a.name} close to its limit: ${formatRupiah(used)} of ${formatRupiah(limit)}.`;
  return { level, message };
}
