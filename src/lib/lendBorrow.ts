import type { LendBorrow } from '@/api';
import { longDate } from './calendar';

/** How each direction is shown: money lent goes out, money borrowed comes in. */
export const DIRECTION = {
  lend: { label: 'Lent', icon: '📤', color: '#B2F2BB', tone: 'income', action: 'Receive', actionLong: 'Receive Payment' },
  borrow: { label: 'Borrowed', icon: '📥', color: '#FFC9C9', tone: 'expense', action: 'Pay', actionLong: 'Pay Back' },
} as const;

/** The line that says where a record stands. */
export function lendBorrowStatus(r: LendBorrow): string {
  if (r.state === 'written_off') return `Written off ${longDate(r.closed_date!)}`;
  if (r.state === 'settled') return 'Settled';
  if (!r.due_date) return 'No due date';
  return r.overdue ? `⚠ Overdue since ${longDate(r.due_date)}` : `Due ${longDate(r.due_date)}`;
}
