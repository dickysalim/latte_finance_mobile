import { type Href } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import type { CardBill } from '@/api';
import { longDate } from '@/lib/calendar';
import { formatRupiah, formatRupiahShort } from '@/lib/money';
import { billDueDate, billMinimumSettled } from '@/lib/settlement';
import { palette, radius } from '@/theme';
import { MenuIcon } from './menu-icon';
import { PlanCard } from './plan-card';
import { useRouter } from '@/lib/useRouter';

/** One card bill, on its own page and on Home. */
export function BillCard({ item: b, today }: { item: CardBill; today: string }) {
  const router = useRouter();
  const due = longDate(billDueDate(b));
  const minimumSettled = billMinimumSettled(b);
  const late = !b.settled && !minimumSettled && today > billDueDate(b);
  return (
    <PlanCard
      icon={
        <View style={styles.badge}>
          <MenuIcon name="cc-bills" color={palette.brand} />
        </View>
      }
      title={b.account_name}
      caption={`Statement ${longDate(b.date)}`}
      amount={formatRupiah(b.amount)}
      amountBelow
      narrowAction
      summary={b.minimum_payment > 0 ? `Minimum payment ${formatRupiah(b.minimum_payment)}` : undefined}
      smallSummary
      mark={b.minimum_payment > 0 ? b.minimum_payment / b.amount : undefined}
      progress={{ left: `Paid ${formatRupiahShort(b.paid)} / ${formatRupiahShort(b.amount).replace('Rp ', '')}`, right: '' }}
      late={late}
      settled={b.settled}
      ratio={b.paid / b.amount}
      status={b.settled ? 'Settled' : minimumSettled ? `✓ Minimum settled\nDue ${due}` : late ? `⚠ Past due since ${due}` : `Due ${due}`}
      action={
        b.settled
          ? undefined
          : { title: 'Pay', label: `Pay ${b.account_name} ${longDate(b.date)}`, onPress: () => router.push(`/manage/pay?kind=bill&id=${b.id}` as Href) }
      }
      editLabel={`Edit bill ${b.account_name} ${longDate(b.date)}`}
      onEdit={() => router.push(`/manage/cc-bill-form?id=${b.id}` as Href)}
    />
  );
}

const styles = StyleSheet.create({
  badge: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: radius.full, backgroundColor: palette.appBorder },
});
