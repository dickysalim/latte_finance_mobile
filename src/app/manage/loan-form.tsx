import { useLocalSearchParams, type Href } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { createLoan, deleteLoan, listAccounts, listCategories, listLoans, onPlanningChanged, updateLoan, type Account, type CategoryGroup, type Loan } from '@/api';
import { AmountLine } from '@/components/accounts/lines';
import { BackButton } from '@/components/back-button';
import { DeleteLink } from '@/components/delete-link';
import { AccountLine, CategoryLine, ListLine } from '@/components/form/choose';
import { FixedLine, LineCard, TypedLine } from '@/components/form/lines';
import { PageHeader } from '@/components/page-header';
import { PanelHeader } from '@/components/panel-header';
import { FormFooter } from '@/components/plans/form-footer';
import { LoanCard, loanRatio, loanState } from '@/components/plans/loan-card';
import { Screen } from '@/components/screen';
import { SkeletonRows, StateCard } from '@/components/state-card';
import { ThemedText } from '@/components/themed-text';
import { longDate, monthsOn } from '@/lib/calendar';
import { spendWarning } from '@/lib/cardLimit';
import { householdToday } from '@/lib/dates';
import { formatRupiah } from '@/lib/money';
import { useDraft } from '@/lib/useDraft';
import { useLeaveGuard } from '@/lib/useLeaveGuard';
import { useLoaded } from '@/lib/useLoaded';
import { useRouter } from '@/lib/useRouter';
import { useSettling, type Settle } from '@/lib/useSettling';
import { useSubmit } from '@/lib/useSubmit';

type Data = { accounts: Account[]; groups: CategoryGroup[]; item?: Loan; today: string };

const SETTLE: Settle<Loan> = { idOf: (l) => l.id, stateOf: loanState, ratioOf: loanRatio, hold: 1900 };

/** Add a loan, or see how far a saved one is and change it in place. A fully paid one is only read. */
export default function LoanFormScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const load = async (): Promise<Data> => {
    const [accounts, groups, items, today] = await Promise.all([listAccounts(), listCategories(), id ? listLoans() : [], householdToday()]);
    const item = items.find((l) => l.id === id);
    if (id && !item) throw new Error('not found');
    return { accounts, groups, item, today };
  };
  // Read again after a payment made from this page.
  const { data, failed, retry } = useLoaded(load, onPlanningChanged);
  const goBack = useLeaveGuard(false).back;
  if (data) return <Page key={JSON.stringify(data.item && { ...data.item, terms_paid: 0, paid_amount: 0 })} {...data} />;
  return (
    <Screen align="top">
      <PageHeader title="Loan" onBack={goBack} />
      {failed ? <StateCard title="Could not load the loan" text="Check the connection and try again." onRetry={retry} /> : <SkeletonRows />}
    </Screen>
  );
}

function Delete({ item, onDelete, onDone }: { item: Loan; onDelete?: () => void; onDone: () => void }) {
  return (
    <DeleteLink
      strong
      label="Delete Loan"
      title={`Delete ${item.name}?`}
      message="Past payments stay in the history. This cannot be undone."
      fallback="Could not delete the loan. Please try again."
      onDelete={async () => {
        await deleteLoan(item.id);
        onDelete?.();
      }}
      onDone={onDone}
    />
  );
}

function Page(data: Data) {
  const router = useRouter();
  const settled = useSettling(data.item ? [data.item] : null, data.item ? SETTLE : undefined);
  const card = data.item ? <LoanCard item={data.item} settled={settled(data.item)} onPay={() => router.push(`/manage/pay?kind=loan&id=${data.item!.id}` as Href)} /> : null;
  if (data.item && loanState(data.item) === 'finished') return <Finished item={data.item} card={card} />;
  return <Form {...data} card={card} />;
}

function Finished({ item, card }: { item: Loan; card: React.ReactNode }) {
  const leave = useLeaveGuard(false);
  const lines: [string, string][] = [
    ['Loan name', item.name],
    ['Monthly payment', formatRupiah(item.monthly_payment_amount)],
    ['Category', item.category_name],
    ['Default account', item.account_name],
    ['Due day', String(item.payment_day)],
    ['Total terms', String(item.total_terms)],
    ['Interest a year', `${item.interest_rate}%`],
  ];
  return (
    <Screen align="top">
      <PanelHeader title="Loan" left={<BackButton />} />
      <View style={styles.form}>
        <ThemedText variant="caption" style={styles.centered}>
          Fully paid. It cannot be changed.
        </ThemedText>
        {card}
        <LineCard>
          {lines.map(([label, value]) => (
            <FixedLine key={label} label={label} value={value} start />
          ))}
        </LineCard>
        <Delete item={item} onDone={leave.back} />
      </View>
    </Screen>
  );
}

function Form({ accounts, groups, item, today, card }: Data & { card: React.ReactNode }) {
  const { draft, set, changed, dirty, reset } = useDraft({
    name: item?.name ?? '',
    categoryId: item?.category_id ?? (null as string | null),
    accountId: item?.account_id ?? (null as string | null),
    payment: item ? String(item.monthly_payment_amount) : '',
    total: item ? String(item.total_terms) : '',
    offset: item?.terms_paid_offset ? String(item.terms_paid_offset) : '',
    rate: item?.interest_rate ? String(item.interest_rate) : '',
    day: item ? String(item.payment_day) : '',
    picked: null as string | null,
  });
  const leave = useLeaveGuard(!!item && dirty);
  const { errors, notice, busy, submit, clear } = useSubmit('Could not save the loan. Please try again.', { loan_name_taken: 'name', loan_terms: 'total_terms' });
  const edit = <K extends keyof typeof draft>(key: K, field: string) => clear(field, set(key));
  const mark = (key: keyof typeof draft) => !!item && changed(key);
  // A card may go over its limit: this warns and does not stop.
  const warning = spendWarning(accounts.find((a) => a.id === draft.accountId), Number(draft.payment));

  // The first month not yet paid when the loan was added, by name. With the terms paid before then it gives the first payment date.
  // Payments made here do not move it.
  const dayNumber = Number(draft.day);
  const dayOk = dayNumber >= 1 && dayNumber <= 31;
  const [paidHere] = useState(item ? item.terms_paid - item.terms_paid_offset : 0);
  // A saved loan shows the one it has. A new one starts from the next due day still ahead, and can be changed.
  const assumed = item
    ? monthsOn(item.start_date, item.terms_paid_offset, item.payment_day).slice(0, 7)
    : dayOk
      ? monthsOn(today, monthsOn(today, 0, dayNumber) < today ? 1 : 0, 1).slice(0, 7)
      : null;
  const month = draft.picked ?? assumed;
  const nearby = Array.from({ length: 25 }, (_, i) => monthsOn(today, i - 12, 1).slice(0, 7));
  const months = (month && !nearby.includes(month) ? [...nearby, month].sort() : nearby).map((id) => ({ id, label: longDate(`${id}-01`).slice(2) }));
  // The server takes the next unpaid date, which is later by the payments made here.
  const nextDue = dayOk && month ? monthsOn(`${month}-01`, paidHere, dayNumber) : undefined;
  const startedAt = dayOk && month && Number(draft.total) > 0 ? monthsOn(`${month}-01`, -Number(draft.offset || 0), dayNumber) : '';

  const save = () =>
    submit(
      {
        name: draft.name.trim() ? undefined : 'Enter a name',
        monthly_payment_amount: Number(draft.payment) > 0 ? undefined : 'Enter the monthly payment',
        category_id: draft.categoryId ? undefined : 'Choose a category',
        account_id: draft.accountId ? undefined : 'Choose an account',
        total_terms: Number(draft.total) > 0 ? undefined : 'Enter the number of months',
        terms_paid_offset: Number(draft.offset || 0) > Number(draft.total) ? 'Cannot be more than the total terms' : undefined,
        payment_day: dayOk ? undefined : 'Enter a day from 1 to 31',
      },
      async () => {
        const input = {
          name: draft.name.trim(),
          category_id: draft.categoryId!,
          account_id: draft.accountId!,
          interest_rate: Number(draft.rate || 0),
          monthly_payment_amount: Number(draft.payment),
          total_terms: Number(draft.total),
          terms_paid_offset: Number(draft.offset || 0),
          payment_day: dayNumber,
        };
        await (item ? updateLoan(item.id, { ...input, next_due: nextDue }) : createLoan({ ...input, next_due: nextDue }));
        leave.done();
      },
    );

  return (
    <Screen align="top" footer={<FormFooter add={item ? undefined : 'Add Loan'} dirty={dirty} busy={busy} notice={notice} warning={warning} onSave={() => void save()} />}>
      <PageHeader title={item ? 'Loan' : 'Add Loan'} onBack={leave.back} undo={item && dirty ? { title: 'Undo all', onPress: reset } : null} />
      <View style={styles.form}>
        {card}
        <LineCard>
          <TypedLine key="name" label="Loan name" value={draft.name} onChangeText={edit('name', 'name')} error={errors.name} changed={mark('name')} maxLength={100} placeholder="Add name" autoCapitalize="words" />
          <AmountLine key="payment" label="Monthly payment" value={draft.payment} onChange={edit('payment', 'monthly_payment_amount')} error={errors.monthly_payment_amount} changed={mark('payment')} />
          <CategoryLine key="category" label="Category" groups={groups.filter((g) => g.type === 'expense')} value={draft.categoryId} onChange={edit('categoryId', 'category_id')} error={errors.category_id} changed={mark('categoryId')} />
          <AccountLine key="account" label="Default account" accounts={accounts} value={draft.accountId} onChange={edit('accountId', 'account_id')} error={errors.account_id} changed={mark('accountId')} />
          <AmountLine key="day" label="Due day" value={draft.day} onChange={edit('day', 'payment_day')} error={errors.payment_day} changed={mark('day')} whole />
          <AmountLine key="total" label="Total terms" value={draft.total} onChange={edit('total', 'total_terms')} error={errors.total_terms} changed={mark('total')} whole />
          <AmountLine key="offset" label="Already paid" value={draft.offset} onChange={edit('offset', 'terms_paid_offset')} error={errors.terms_paid_offset} changed={mark('offset')} guide="Optional" whole />
          <ListLine key="first" label="First tracked payment" title="Choose Month" options={months} value={month} onChange={set('picked')} changed={mark('picked')} />
          <FixedLine key="started" label="Loan started" value={longDate(startedAt) || 'Filled in automatically'} start />
          <AmountLine key="rate" label="Interest a year" value={draft.rate} onChange={edit('rate', 'interest_rate')} error={errors.interest_rate} changed={mark('rate')} guide="Optional" bare />
        </LineCard>
        <ThemedText variant="caption" style={styles.hint}>
          Already paid: terms paid before you added it here. First tracked payment: the first month still unpaid then.
        </ThemedText>
        {item ? <Delete item={item} onDelete={leave.done} onDone={leave.back} /> : null}
      </View>
      {leave.sheet}
    </Screen>
  );
}

const styles = StyleSheet.create({
  form: { gap: 12 },
  centered: { textAlign: 'center' },
  hint: { marginTop: -4, marginHorizontal: 16 },
});
