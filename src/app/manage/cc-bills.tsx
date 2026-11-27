import { useRouter, type Href } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { listCardBills } from '@/api';
import { ListPage } from '@/components/list-page';
import { MenuIcon } from '@/components/menu-icon';
import { PlanCard } from '@/components/plan-card';
import { longDate } from '@/lib/calendar';
import { formatRupiah } from '@/lib/money';
import { palette, radius } from '@/theme';

/** Credit Card Bills (stories 28, 29): each statement, what is paid and what remains. */
export default function CardBillsScreen() {
  const router = useRouter();
  return (
    <ListPage
      title="Credit Card Bills"
      add={{ title: '+ Add Bill', onPress: () => router.push('/manage/cc-bill-form' as Href) }}
      load={listCardBills}
      empty="No bills yet. Enter the statement of a credit card each month."
      problem="Could not load the bills. Please try again."
    >
      {(bills) =>
        bills.map((b) => (
          <PlanCard
            key={b.id}
            icon={
              <View style={styles.badge}>
                <MenuIcon name="cc-bills" color={palette.brand} />
              </View>
            }
            title={b.account_name}
            caption={`Statement ${longDate(b.date)}`}
            amount={formatRupiah(b.amount)}
            ratio={b.paid / b.amount}
            status={b.settled ? 'Settled' : `Remaining ${formatRupiah(b.remaining)}`}
            action={
              b.settled
                ? undefined
                : { title: 'Pay', label: `Pay ${b.account_name} ${longDate(b.date)}`, onPress: () => router.push(`/manage/pay?kind=bill&id=${b.id}` as Href) }
            }
            editLabel={`Edit bill ${b.account_name} ${longDate(b.date)}`}
            onEdit={() => router.push(`/manage/cc-bill-form?id=${b.id}` as Href)}
          />
        ))
      }
    </ListPage>
  );
}

const styles = StyleSheet.create({
  badge: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: radius.full, backgroundColor: palette.appBorder },
});
