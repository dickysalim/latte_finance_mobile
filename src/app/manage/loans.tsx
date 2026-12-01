import { type Href } from 'expo-router';

import { listLoans } from '@/api';
import { GroupIcon } from '@/components/group-icon';
import { ListPage } from '@/components/list-page';
import { PlanCard } from '@/components/plan-card';
import { longDate } from '@/lib/calendar';
import { formatRupiah, formatRupiahShort } from '@/lib/money';
import { useRouter } from '@/lib/useRouter';

/** Loan (story 31): instalment loans, how many terms are paid and when each one ends. */
export default function LoansScreen() {
  const router = useRouter();
  return (
    <ListPage
      title="Loan"
      add={{ label: 'Add Loan', onPress: () => router.push('/manage/loan-form' as Href) }}
      load={listLoans}
      empty="No loans yet. Add one such as a car lease or a home loan."
      problem="Could not load the loans. Please try again."
    >
      {(loans) =>
        loans.map((l) => {
          const done = l.terms_left <= 0;
          const late = l.terms_missed > 0;
          return (
            <PlanCard
              key={l.id}
              icon={<GroupIcon icon={l.category_icon} color={l.color} />}
              title={l.name}
              caption={l.account_name}
              summary={`Paid ${formatRupiahShort(l.paid_amount)} / ${formatRupiahShort(l.monthly_payment_amount * l.total_terms).replace('Rp ', '')}`}
              progress={{
                left: `${l.terms_paid} of ${l.total_terms} terms paid · ${Math.floor((l.terms_paid / l.total_terms) * 100)}%`,
                right: `Ends ${longDate(l.finish_date)}`,
              }}
              narrowAction
              amount={formatRupiah(l.monthly_payment_amount)}
              ratio={l.terms_paid / l.total_terms}
              amountBelow
              late={late}
              status={
                done
                  ? 'Fully paid'
                  : late
                    ? `⚠ ${l.terms_missed} ${l.terms_missed === 1 ? 'term' : 'terms'} missed since ${longDate(l.due_date)}`
                    : l.paid
                      ? 'Paid this cycle'
                      : `Due ${longDate(l.due_date)}`
              }
              action={done ? undefined : { title: 'Pay', label: `Pay ${l.name}`, onPress: () => router.push(`/manage/pay?kind=loan&id=${l.id}` as Href) }}
              editLabel={`Edit loan ${l.name}`}
              onEdit={() => router.push(`/manage/loan-form?id=${l.id}` as Href)}
            />
          );
        })
      }
    </ListPage>
  );
}
