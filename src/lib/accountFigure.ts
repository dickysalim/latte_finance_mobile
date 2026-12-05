import type { Account } from '@/api';
import { palette } from '@/theme';
import { cardLimit } from './cardLimit';
import { formatRupiah, roundMoney } from './money';

/** A card is nearly used up when this share of its limit, or less, is left. */
const LITTLE = 0.2;

/** What an account has to spend: its balance, or on a credit card what is left of the limit, with how loudly to say it. */
export function accountFigure(a: Account): { text: string; color?: string; used?: number } {
  if (a.type !== 'credit_card') return { text: formatRupiah(a.balance), color: a.balance < 0 ? palette.error : undefined };
  const { limit, used } = cardLimit(a);
  const left = roundMoney(limit - used);
  const color = left < 0 ? palette.error : left <= limit * LITTLE ? palette.warning : undefined;
  return { text: `${formatRupiah(left)} left`, color, used: limit > 0 ? Math.min(1, used / limit) : 0 };
}
