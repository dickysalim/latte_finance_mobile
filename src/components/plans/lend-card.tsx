import type { LendBorrow } from '@/api';
import { longDate } from '@/lib/calendar';
import { DIRECTION, lendBorrowStatus } from '@/lib/lendBorrow';
import { cutRupiah, formatRupiah } from '@/lib/money';
import type { Settled, Settle } from '@/lib/useSettling';
import { GroupIcon } from '../group-icon';
import { RankedCard } from './ranked-card';

export const LEND_SETTLE: Settle<LendBorrow> = { idOf: (r) => r.id, stateOf: (r) => r.state, ratioOf: (r) => r.paid / r.amount, hold: 1900 };

type Props = { item: LendBorrow; settled: Settled; onPay: () => void; onOpen?: () => void };

/** One thing lent or borrowed: with whom, how much came back, and what is left. */
export function LendCard({ item: r, settled, onPay, onOpen }: Props) {
  const way = DIRECTION[r.direction];
  const over = settled.state !== 'open';
  const gone = settled.state === 'written_off';
  const late = !over && r.overdue;
  const verb = onOpen ? way.action : way.actionLong;
  return (
    <RankedCard
      icon={<GroupIcon icon={way.icon} color={way.color} />}
      title={r.name}
      caption={`${way.label} ${r.direction === 'lend' ? 'to' : 'from'} ${r.person_name}`}
      pill={late ? { label: 'Overdue', tone: 'bad' } : onOpen ? undefined : { label: way.label, tone: r.direction === 'lend' ? 'good' : 'bad' }}
      paid={`Paid back ${cutRupiah(r.paid)}`}
      of={`of ${cutRupiah(r.amount)}`}
      ratio={settled.ratio}
      ends={[`Since ${longDate(r.date)}`, `${r.payments.length} ${r.payments.length === 1 ? 'payment' : 'payments'}`]}
      amount={formatRupiah(settled.state === 'settled' ? r.amount : r.remaining)}
      status={over ? lendBorrowStatus({ ...r, state: settled.state as LendBorrow['state'] }) : lendBorrowStatus({ ...r, state: 'open' })}
      statusBad={late}
      look={gone ? 'gone' : over ? 'settled' : late ? 'late' : undefined}
      stamp={over ? { label: gone ? 'WRITTEN OFF' : 'SETTLED', tone: gone ? 'grey' : 'good', landing: settled.stamping, delay: gone ? 0 : 900 } : undefined}
      action={over ? undefined : { title: verb, label: `${verb} ${r.name}`, onPress: onPay }}
      openLabel={onOpen ? `Open ${r.name}` : undefined}
      onPress={onOpen}
    />
  );
}
