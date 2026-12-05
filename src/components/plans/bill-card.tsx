import { StyleSheet, View } from 'react-native';

import type { CardBill } from '@/api';
import { longDate } from '@/lib/calendar';
import { cutRupiah, formatRupiah } from '@/lib/money';
import { billDueDate, billMinimumSettled } from '@/lib/settlement';
import type { Settle, Settled } from '@/lib/useSettling';
import { palette, radius } from '@/theme';
import { MenuIcon } from '../menu-icon';
import { RankedCard } from './ranked-card';

export const BILL_SETTLE: Settle<CardBill> = { idOf: (b) => b.id, stateOf: (b) => (b.settled ? 'settled' : 'open'), ratioOf: (b) => b.paid / b.amount, hold: 1900 };

/** Unpaid, its due date gone by, and not even the minimum paid. */
export const pastDue = (b: CardBill, today: string) => !b.settled && !billMinimumSettled(b) && today > billDueDate(b);

type Props = { item: CardBill; today: string; settled: Settled; onPay: () => void; onOpen?: () => void };

/** One statement: the card, how much of it is paid against its minimum, and what is left. */
export function BillCard({ item: b, today, settled, onPay, onOpen }: Props) {
  const paid = settled.state === 'settled';
  const late = !paid && pastDue(b, today);
  const due = longDate(billDueDate(b));
  const minimum = b.minimum_payment;
  return (
    <RankedCard
      icon={
        <View style={styles.badge}>
          <MenuIcon name="cc-bills" color={palette.brand} />
        </View>
      }
      title={b.account_name}
      caption={`Statement ${longDate(b.date)}`}
      pill={late ? { label: 'Past due', tone: 'bad' } : !paid && billMinimumSettled(b) ? { label: 'Minimum paid', tone: 'warn' } : undefined}
      paid={`Paid ${cutRupiah(b.paid)}`}
      of={`of ${cutRupiah(b.amount)}`}
      ratio={settled.ratio}
      mark={minimum > 0 ? minimum / b.amount : undefined}
      ends={[minimum > 0 ? `Minimum ${formatRupiah(minimum)}` : 'No minimum', '']}
      amount={formatRupiah(paid ? b.amount : b.remaining)}
      status={paid ? 'Paid in full' : late ? `Past due since ${due}` : `Due ${due}`}
      statusBad={late}
      look={paid ? 'settled' : late ? 'late' : undefined}
      stamp={paid ? { label: 'SETTLED', landing: settled.stamping, delay: 900 } : undefined}
      action={paid ? undefined : { title: 'Pay', label: `Pay ${b.account_name} ${longDate(b.date)}`, onPress: onPay }}
      openLabel={onOpen ? `Open bill ${b.account_name} ${longDate(b.date)}` : undefined}
      onPress={onOpen}
    />
  );
}

const styles = StyleSheet.create({
  badge: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: radius.full, backgroundColor: palette.border },
});
