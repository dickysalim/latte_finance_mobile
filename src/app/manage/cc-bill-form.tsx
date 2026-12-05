import { useLocalSearchParams, type Href } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { createCardBill, deleteCardBill, listAccounts, listCardBills, onPlanningChanged, updateCardBill, type Account, type CardBill } from '@/api';
import { AmountLine } from '@/components/accounts/lines';
import { DeleteLink } from '@/components/delete-link';
import { AccountLine } from '@/components/form/choose';
import { DateLine } from '@/components/form/date-line';
import { FixedLine, LineCard } from '@/components/form/lines';
import { PageHeader } from '@/components/page-header';
import { BILL_SETTLE, BillCard } from '@/components/plans/bill-card';
import { FormFooter } from '@/components/plans/form-footer';
import { Screen } from '@/components/screen';
import { SkeletonRows, StateCard } from '@/components/state-card';
import { ThemedText } from '@/components/themed-text';
import { longDate, monthsOn } from '@/lib/calendar';
import { householdToday } from '@/lib/dates';
import { formatRupiah } from '@/lib/money';
import { billDueDate } from '@/lib/settlement';
import { useDraft } from '@/lib/useDraft';
import { useLeaveGuard } from '@/lib/useLeaveGuard';
import { useLoaded } from '@/lib/useLoaded';
import { useRouter } from '@/lib/useRouter';
import { useSettling } from '@/lib/useSettling';
import { useSubmit } from '@/lib/useSubmit';

type Data = { cards: Account[]; bills: CardBill[]; today: string; item?: CardBill };

/** The card to start a new bill on: of those whose latest statement is not entered yet, the one whose day came last. */
export function nextCard(cards: Account[], bills: CardBill[], today: string): string | null {
  const waiting = cards
    .filter((c) => c.bill_day)
    .map((c) => {
      const now = monthsOn(today, 0, c.bill_day!);
      return { id: c.id, on: now <= today ? now : monthsOn(today, -1, c.bill_day!) };
    })
    .filter((c) => !bills.some((b) => b.account_id === c.id && b.date.slice(0, 7) === c.on.slice(0, 7)))
    .sort((a, b) => b.on.localeCompare(a.on));
  return waiting[0]?.id ?? cards[0]?.id ?? null;
}

/** Add a credit card statement, or see how far a saved one is paid and change it in place. A paid one is only read. */
export default function CardBillFormScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const load = async (): Promise<Data> => {
    const [accounts, today, bills] = await Promise.all([listAccounts(), householdToday(), listCardBills()]);
    const item = bills.find((b) => b.id === id);
    if (id && !item) throw new Error('not found');
    return { cards: accounts.filter((a) => a.type === 'credit_card'), bills, today, item };
  };
  // Read again after a payment made from this page.
  const { data, failed, retry } = useLoaded(load, onPlanningChanged);
  const goBack = useLeaveGuard(false).back;
  if (data) return <Page key={JSON.stringify(data.item && { ...data.item, paid: 0, remaining: 0 })} {...data} />;
  return (
    <Screen align="top">
      <PageHeader title="Bill" onBack={goBack} />
      {failed ? <StateCard title="Could not load the bill" text="Check the connection and try again." onRetry={retry} /> : <SkeletonRows />}
    </Screen>
  );
}

function Page(data: Data) {
  const router = useRouter();
  const { item, today } = data;
  const settled = useSettling(item ? [item] : null, item ? BILL_SETTLE : undefined);
  const card = item ? <BillCard item={item} today={today} settled={settled(item)} onPay={() => router.push(`/manage/pay?kind=bill&id=${item.id}` as Href)} /> : null;
  if (item?.settled) return <Paid item={item} card={card} />;
  return <Form {...data} card={card} />;
}

function Delete({ item, onDelete, onDone }: { item: CardBill; onDelete?: () => void; onDone: () => void }) {
  return (
    <DeleteLink
      strong
      label="Delete Bill"
      title="Delete this bill?"
      message="Payments already made stay in the history. This cannot be undone."
      fallback="Could not delete the bill. Please try again."
      onDelete={async () => {
        await deleteCardBill(item.id);
        onDelete?.();
      }}
      onDone={onDone}
    />
  );
}

function Paid({ item, card }: { item: CardBill; card: React.ReactNode }) {
  const leave = useLeaveGuard(false);
  return (
    <Screen align="top">
      <PageHeader title="Bill" onBack={leave.back} />
      <View style={styles.form}>
        <ThemedText variant="caption" style={styles.centered}>
          Paid in full. It cannot be changed.
        </ThemedText>
        {card}
        <LineCard>
          <FixedLine key="amount" label="Bill amount" value={formatRupiah(item.amount)} start />
          <FixedLine key="minimum" label="Minimum payment" value={formatRupiah(item.minimum_payment)} start />
          <FixedLine key="card" label="Card" value={item.account_name} start />
          <FixedLine key="date" label="Statement date" value={longDate(item.date)} start />
          <FixedLine key="due" label="Due date" value={longDate(billDueDate(item))} start />
        </LineCard>
        <Delete item={item} onDone={leave.back} />
      </View>
    </Screen>
  );
}

function Form({ cards, bills, today, item, card }: Data & { card: React.ReactNode }) {
  const { draft, set, changed, dirty, reset } = useDraft({
    cardId: item?.account_id ?? nextCard(cards, bills, today),
    date: item?.date ?? today,
    amount: item ? String(item.amount) : '',
    minimum: item?.minimum_payment ? String(item.minimum_payment) : '',
  });
  const leave = useLeaveGuard(!!item && dirty);
  const { errors, notice, busy, submit, clear } = useSubmit('Could not save the bill. Please try again.', { bill_date_taken: 'date' });
  const edit = <K extends keyof typeof draft>(key: K, field: string) => clear(field, set(key));
  const mark = (key: keyof typeof draft) => !!item && changed(key);

  const save = () =>
    submit(
      {
        account_id: draft.cardId ? undefined : 'Choose a credit card',
        amount: Number(draft.amount) > 0 ? undefined : 'Enter the bill amount',
        minimum_payment: Number(draft.minimum || 0) > Number(draft.amount) ? 'Cannot be more than the amount' : undefined,
      },
      async () => {
        const input = { account_id: draft.cardId!, date: draft.date, amount: Number(draft.amount), minimum_payment: Number(draft.minimum || 0) };
        await (item ? updateCardBill(item.id, input) : createCardBill(input));
        leave.done();
      },
    );

  return (
    <Screen align="top" footer={<FormFooter add={item ? undefined : 'Add Bill'} dirty={dirty} busy={busy} notice={notice} onSave={() => void save()} />}>
      <PageHeader title={item ? 'Bill' : 'Add Bill'} onBack={leave.back} undo={item && dirty ? { title: 'Undo all', onPress: reset } : null} />
      <View style={styles.form}>
        {card}
        <LineCard>
          <AmountLine key="amount" label="Bill amount" value={draft.amount} onChange={edit('amount', 'amount')} error={errors.amount} changed={mark('amount')} />
          <AmountLine key="minimum" label="Minimum payment" value={draft.minimum} onChange={edit('minimum', 'minimum_payment')} error={errors.minimum_payment} changed={mark('minimum')} guide="Optional" />
          {/* The card of a bill cannot change. */}
          {item ? (
            <FixedLine key="card" label="Card" value={item.account_name} start />
          ) : (
            <AccountLine key="card" label="Card" accounts={cards} value={draft.cardId} onChange={edit('cardId', 'account_id')} error={errors.account_id} />
          )}
          <DateLine short key="date" label="Statement date" value={draft.date} onChange={edit('date', 'date')} error={errors.date} changed={mark('date')} />
          <FixedLine key="due" label="Due date" value={longDate(billDueDate({ date: draft.date } as CardBill))} start />
        </LineCard>
        {cards.length === 0 && !item ? <ThemedText variant="caption">Add a credit card on the Accounts tab first.</ThemedText> : null}
        {item ? <Delete item={item} onDelete={leave.done} onDone={leave.back} /> : null}
      </View>
      {leave.sheet}
    </Screen>
  );
}

const styles = StyleSheet.create({
  form: { gap: 12 },
  centered: { textAlign: 'center' },
});
