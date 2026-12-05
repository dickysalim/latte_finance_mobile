import type { Loan } from '@/api';
import { longDate } from '@/lib/calendar';
import { cutRupiah, formatRupiah } from '@/lib/money';
import type { Settled } from '@/lib/useSettling';
import { GroupIcon } from '../group-icon';
import { RankedCard } from './ranked-card';

/** Finished once every term is paid; settled while this cycle's is and none is missed. */
export const loanState = (l: Loan) => (l.terms_left <= 0 ? 'finished' : l.paid && !l.terms_missed ? 'settled' : 'open');
export const loanRatio = (l: Loan) => l.terms_paid / l.total_terms;

type Props = {
  item: Loan;
  settled: Settled;
  onPay: () => void;
  /** Left out on the loan's own page, where paying ahead is offered on the card. */
  onOpen?: () => void;
};

/** One loan: who, how far along, and what to pay next. */
export function LoanCard({ item: l, settled, onPay, onOpen }: Props) {
  const { state } = settled;
  const done = state === 'finished';
  const ahead = state === 'settled';
  const missed = state === 'open' ? l.terms_missed : 0;
  const label = ahead && !onOpen ? 'Pay next term' : 'Pay';
  return (
    <RankedCard
      icon={<GroupIcon icon={l.category_icon} color={l.color} />}
      title={l.name}
      caption={l.account_name}
      pill={missed ? { label: `${missed} missed`, tone: 'bad' } : undefined}
      paid={`Paid ${cutRupiah(l.paid_amount)}`}
      of={`of ${cutRupiah(l.monthly_payment_amount * l.total_terms)}`}
      ratio={settled.ratio}
      ends={[`${l.terms_paid} of ${l.total_terms} terms paid`, done ? 'Ended' : `Ends ${longDate(l.finish_date)}`]}
      amount={formatRupiah(l.monthly_payment_amount)}
      status={done ? 'Fully paid' : missed ? `Missed since ${longDate(l.due_date)}` : l.paid ? `Paid this cycle · next ${longDate(l.due_date)}` : `Due ${longDate(l.due_date)}`}
      statusBad={!!missed}
      look={missed ? 'late' : (done || ahead) && onOpen ? 'settled' : undefined}
      // The bar moves first, then the stamp lands.
      stamp={(done || ahead) && onOpen ? { label: done ? 'FINISHED' : 'SETTLED', landing: settled.stamping, delay: 900 } : undefined}
      action={done || (ahead && onOpen) ? undefined : { title: label, label: `${label} ${l.name}`, onPress: onPay }}
      openLabel={onOpen ? `Open loan ${l.name}` : undefined}
      onPress={onOpen}
    />
  );
}
