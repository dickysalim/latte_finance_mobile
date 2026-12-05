import { type Href } from 'expo-router';

import { listLoans, type Loan } from '@/api';
import { ListPage } from '@/components/list-page';
import { LoanCard, loanRatio, loanState } from '@/components/plans/loan-card';
import { Moving } from '@/components/plans/moving';
import { TotalsCard } from '@/components/plans/totals-card';
import { cutRupiah, formatRupiah, roundMoney } from '@/lib/money';
import { useRouter } from '@/lib/useRouter';
import type { Settle } from '@/lib/useSettling';

const TABS = [
  { value: 'ongoing', label: 'Ongoing', empty: 'No ongoing loans.', holds: (_: Loan, place: string) => place !== 'finished' },
  { value: 'finished', label: 'Finished', empty: 'No finished loans yet.', holds: (_: Loan, place: string) => place === 'finished' },
] as const;

const SETTLE: Settle<Loan> = { idOf: (l) => l.id, stateOf: loanState, ratioOf: loanRatio, hold: 1900 };

function totals(loans: Loan[], tab: string) {
  const sum = (of: (l: Loan) => number) => roundMoney(loans.reduce((total, l) => total + of(l), 0));
  if (tab === 'finished') {
    return <TotalsCard totals={[{ label: 'Paid on finished loans', value: cutRupiah(sum((l) => l.paid_amount)) }, { label: 'Loans finished', value: String(loans.length) }]} />;
  }
  const missed = sum((l) => l.terms_missed);
  return (
    <TotalsCard
      totals={[
        { label: 'Still to pay this cycle', value: formatRupiah(sum((l) => (loanState(l) === 'open' ? l.monthly_payment_amount * Math.max(1, l.terms_missed) : 0))) },
        { label: 'Left on all loans', value: cutRupiah(sum((l) => l.monthly_payment_amount * Math.max(0, l.terms_left))) },
      ]}
      warning={missed > 0 && `${missed} ${missed === 1 ? 'term' : 'terms'} missed`}
    />
  );
}

/** Loan (story 31): instalment loans, how many terms are paid and when each one ends. */
export default function LoansScreen() {
  const router = useRouter();
  return (
    <ListPage
      title="Loan"
      add={{ label: 'Add Loan', onPress: () => router.push('/manage/loan-form' as Href) }}
      load={listLoans}
      tabs={TABS}
      totals={totals}
      settle={SETTLE}
      empty="No loans yet. Add one such as a car lease or a home loan."
      problem="Could not load the loans"
    >
      {(loans, settled) =>
        loans.map((l) => (
          <Moving key={l.id} landed={settled(l).stamping}>
            <LoanCard item={l} settled={settled(l)} onOpen={() => router.push(`/manage/loan-form?id=${l.id}` as Href)} onPay={() => router.push(`/manage/pay?kind=loan&id=${l.id}` as Href)} />
          </Moving>
        ))
      }
    </ListPage>
  );
}
