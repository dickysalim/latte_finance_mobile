import { useLocalSearchParams, type Href } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { createLendBorrow, deleteLendBorrow, listAccounts, listLendBorrow, onPlanningChanged, reopenLendBorrow, updateLendBorrow, writeOffLendBorrow, type Account, type LendBorrow } from '@/api';
import { AmountLine } from '@/components/accounts/lines';
import { Button } from '@/components/button';
import { ChoicePills } from '@/components/choice-pills';
import { DeleteLink } from '@/components/delete-link';
import { AccountLine } from '@/components/form/choose';
import { DateLine } from '@/components/form/date-line';
import { FixedLine, LineCard, SwitchLine, TypedLine } from '@/components/form/lines';
import { Notice } from '@/components/notice';
import { PageHeader } from '@/components/page-header';
import { FormFooter } from '@/components/plans/form-footer';
import { LEND_SETTLE, LendCard } from '@/components/plans/lend-card';
import { Screen } from '@/components/screen';
import { SkeletonRows, StateCard } from '@/components/state-card';
import { ThemedText } from '@/components/themed-text';
import { longDate } from '@/lib/calendar';
import { spendWarning } from '@/lib/cardLimit';
import { householdToday } from '@/lib/dates';
import { toFormProblem } from '@/lib/errors';
import { formatRupiah } from '@/lib/money';
import { useDraft } from '@/lib/useDraft';
import { useLeaveGuard } from '@/lib/useLeaveGuard';
import { useLoaded } from '@/lib/useLoaded';
import { useRouter } from '@/lib/useRouter';
import { useSettling } from '@/lib/useSettling';
import { useSubmit } from '@/lib/useSubmit';
import { floatingRow, palette, radius, spacing } from '@/theme';

type Data = { accounts: Account[]; item?: LendBorrow; today: string };

const DIRECTIONS = [
  { value: 'lend', label: 'Lent' },
  { value: 'borrow', label: 'Borrowed' },
] as const;

/** Add money lent or borrowed, or one saved record: where it stands, what was paid back, and its details changed in place. */
export default function LendBorrowFormScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const load = async (): Promise<Data> => {
    const [accounts, records, today] = await Promise.all([listAccounts(), id ? listLendBorrow() : [], householdToday()]);
    const item = records.find((r) => r.id === id);
    if (id && !item) throw new Error('not found');
    return { accounts, item, today };
  };
  const { data, failed, retry } = useLoaded(load, onPlanningChanged);
  const goBack = useLeaveGuard(false).back;
  if (data) return <Page key={JSON.stringify(data.item && { ...data.item, payments: 0, paid: 0, remaining: 0 })} {...data} />;
  return (
    <Screen align="top">
      <PageHeader title="Lend & Borrow" onBack={goBack} />
      {failed ? <StateCard title="Could not load this page" text="Check the connection and try again." onRetry={retry} /> : <SkeletonRows />}
    </Screen>
  );
}

/** The record as it stands, and what was paid back on it. */
function Standing({ item }: { item: LendBorrow }) {
  const router = useRouter();
  const settled = useSettling([item], LEND_SETTLE);
  return (
    <>
      <LendCard item={item} settled={settled(item)} onPay={() => router.push(`/manage/pay?kind=debt&id=${item.id}` as Href)} />
      <ThemedText variant="caption" style={styles.hint}>
        {`${item.paid_offset > 0 ? `Includes ${formatRupiah(item.paid_offset)} paid back before it was added here. ` : ''}${item.recorded ? `Counted in the balance of ${item.account_name}.` : 'The amount itself was not counted in any balance.'}`}
      </ThemedText>
      <ThemedText variant="label">Payments</ThemedText>
      {item.payments.length === 0 ? (
        <ThemedText variant="caption">No payments yet.</ThemedText>
      ) : (
        <View style={styles.payments}>
          {item.payments.map((p, i) => (
            <View key={p.id} style={[styles.payment, i > 0 && styles.divided]}>
              <View>
                <ThemedText variant="rowTitle">{longDate(p.date)}</ThemedText>
                <ThemedText variant="rowDetail">{p.account_name}</ThemedText>
              </View>
              <ThemedText>{formatRupiah(p.amount)}</ThemedText>
            </View>
          ))}
        </View>
      )}
    </>
  );
}

/** Deleting is for a mistake: only while nothing was paid back here. */
function Delete({ item }: { item: LendBorrow }) {
  const router = useRouter();
  if (item.payments.length > 0) return null;
  return (
    <DeleteLink
      strong
      label="Delete"
      title={`Delete ${item.name}?`}
      message={item.recorded ? `For a mistake. ${formatRupiah(item.amount)} ${item.direction === 'lend' ? 'returns to' : 'is taken back from'} ${item.account_name}. This cannot be undone.` : 'For a mistake. No balance changes. This cannot be undone.'}
      fallback="Could not delete it. Please try again."
      onDelete={() => deleteLendBorrow(item.id)}
      onDone={() => router.dismissTo('/manage/lend-borrow' as Href)}
    />
  );
}

function Page(data: Data) {
  if (data.item && data.item.state !== 'open') return <Finished item={data.item} />;
  return <Form {...data} />;
}

function Finished({ item }: { item: LendBorrow }) {
  const leave = useLeaveGuard(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const writtenOff = item.state === 'written_off';
  async function reopen() {
    setBusy(true);
    setProblem(null);
    try {
      await reopenLendBorrow(item.id);
    } catch (e) {
      setProblem(toFormProblem(e).message ?? 'Could not reopen it. Please try again.');
    }
    setBusy(false);
  }
  const lines: [string, string][] = [
    ['Amount', formatRupiah(item.amount)],
    ['Name', item.name],
    [item.direction === 'lend' ? 'Lent to' : 'Borrowed from', item.person_name],
    ['Description', item.description || 'None'],
    ['Account', item.account_name],
    ['Date', longDate(item.date)],
    ['Due date', longDate(item.due_date ?? '') || 'No due date'],
  ];
  return (
    <Screen align="top">
      <PageHeader title="Lend & Borrow" onBack={leave.back} />
      <View style={styles.form}>
        <ThemedText variant="caption" style={styles.centered}>
          {writtenOff ? 'Written off. Reopen it to change it.' : 'Settled. It cannot be changed.'}
        </ThemedText>
        <Standing item={item} />
        <ThemedText variant="label">Details</ThemedText>
        <LineCard>
          {lines.map(([label, value]) => (
            <FixedLine key={label} label={label} value={value} start />
          ))}
        </LineCard>
        {problem ? <Notice tone="error">{problem}</Notice> : null}
        {writtenOff ? <Button title="Reopen" variant="secondary" loading={busy} onPress={() => void reopen()} /> : <Delete item={item} />}
      </View>
    </Screen>
  );
}

function Form({ accounts, item, today }: Data) {
  const [direction, setDirection] = useState<LendBorrow['direction']>(item?.direction ?? 'lend');
  const [record, setRecord] = useState(item?.recorded ?? true);
  const { draft, set, changed, dirty, reset } = useDraft({
    amount: item ? String(item.amount) : '',
    name: item?.name ?? '',
    person: item?.person_name ?? '',
    description: item?.description ?? '',
    accountId: item?.account_id ?? (null as string | null),
    date: item?.date ?? today,
    due: item?.due_date ?? '',
    hidden: item?.exclude_from_pnl ?? true,
    offset: item?.paid_offset ? String(item.paid_offset) : '',
  });
  const leave = useLeaveGuard(!!item && dirty);
  const { errors, notice, busy, submit, clear } = useSubmit('Could not save. Please try again.', { below_repaid: 'amount' });
  const edit = <K extends keyof typeof draft>(key: K, field: string) => clear(field, set(key));
  const mark = (key: keyof typeof draft) => !!item && changed(key);
  const lent = direction === 'lend';
  // Lending from a card spends on it; it may go over its limit, which warns and does not stop.
  const warning = !item && lent && record ? spendWarning(accounts.find((a) => a.id === draft.accountId), Number(draft.amount)) : null;
  const paidHere = item ? item.payments.reduce((sum, p) => sum + p.amount, 0) : 0;
  const balanceWords = lent ? 'Take it from the account balance' : 'Add it to the account balance';

  const save = () =>
    submit(
      {
        name: draft.name.trim() ? undefined : 'Enter a name',
        person_name: draft.person.trim() ? undefined : 'Enter who',
        amount: Number(draft.amount) > 0 ? undefined : 'Enter the amount',
        account_id: draft.accountId ? undefined : 'Choose an account',
        paid_offset: !record && Number(draft.offset || 0) + paidHere > Number(draft.amount) ? 'Cannot be more than the amount' : undefined,
        due_date: draft.due && draft.due < draft.date ? 'Cannot be before the date' : undefined,
      },
      async () => {
        const input = {
          name: draft.name.trim(),
          person_name: draft.person.trim(),
          description: draft.description.trim(),
          amount: Number(draft.amount),
          date: draft.date,
          due_date: draft.due || null,
          // Money counted in the balance moves in full: nothing was paid back before.
          paid_offset: record ? 0 : Number(draft.offset || 0),
          account_id: draft.accountId!,
          exclude_from_pnl: draft.hidden,
        };
        await (item ? updateLendBorrow(item.id, input) : createLendBorrow({ ...input, direction, record_transaction: record }));
        leave.done();
      },
    );

  const add = lent ? 'Add Lend' : 'Add Borrow';
  return (
    <Screen align="top" footer={<FormFooter add={item ? undefined : add} dirty={dirty} busy={busy} notice={notice} warning={warning} onSave={() => void save()} />}>
      <PageHeader title={item ? 'Lend & Borrow' : 'Add Lend or Borrow'} onBack={leave.back} undo={item && dirty ? { title: 'Undo all', onPress: reset } : null} />
      <View style={styles.form}>
        {item ? (
          <>
            <Standing item={item} />
            <ThemedText variant="label">Details</ThemedText>
          </>
        ) : (
          <ChoicePills options={DIRECTIONS} value={direction} equal onChange={setDirection} />
        )}
        <LineCard>
          <AmountLine key="amount" label="Amount" value={draft.amount} onChange={edit('amount', 'amount')} error={errors.amount} changed={mark('amount')} />
          <TypedLine key="name" label="Name" value={draft.name} onChangeText={edit('name', 'name')} error={errors.name} changed={mark('name')} maxLength={100} placeholder="What for" autoCapitalize="sentences" />
          <TypedLine key="person" label={lent ? 'Lent to' : 'Borrowed from'} value={draft.person} onChangeText={edit('person', 'person_name')} error={errors.person_name} changed={mark('person')} maxLength={100} placeholder="Who" autoCapitalize="words" />
          <TypedLine key="description" label="Description" value={draft.description} onChangeText={set('description')} error={errors.description} changed={mark('description')} maxLength={500} placeholder="Optional" paragraphs height={96} />
          <AccountLine key="account" label="Account" accounts={accounts} value={draft.accountId} onChange={edit('accountId', 'account_id')} error={errors.account_id} changed={mark('accountId')} />
          <DateLine short key="date" value={draft.date} onChange={edit('date', 'date')} error={errors.date} changed={mark('date')} />
          <DateLine short key="due" label="Due date" value={draft.due} onChange={edit('due', 'due_date')} error={errors.due_date} changed={mark('due')} empty="No due date" future min={draft.date} />
          {record ? null : <AmountLine key="offset" label="Already paid back" value={draft.offset} onChange={edit('offset', 'paid_offset')} error={errors.paid_offset} changed={mark('offset')} guide="Optional" />}
        </LineCard>
        {draft.due ? (
          <Button title="No due date" variant="ghost" compact onPress={() => set('due')('')} />
        ) : null}
        <LineCard>
          {item ? null : <SwitchLine key="record" label={balanceWords} on={record} onToggle={() => setRecord((r) => !r)} />}
          {record ? <SwitchLine key="hidden" label="Hide from calculations" on={draft.hidden} changed={mark('hidden')} onToggle={() => set('hidden')(!draft.hidden)} /> : null}
        </LineCard>
        {item?.recorded ? (
          <ThemedText variant="caption" style={styles.hint}>
            Changing the amount, date or account also changes the balance.
          </ThemedText>
        ) : null}
        {item ? (
          <>
            <DeleteLink
              label="Write Off"
              title={`Write off ${item.name}?`}
              message={`${formatRupiah(item.remaining)} will no longer be expected. No balance changes. You can reopen it.`}
              confirm="Write Off"
              fallback="Could not write it off. Please try again."
              onDelete={async () => {
                await writeOffLendBorrow(item.id);
                leave.done();
              }}
              // The stamp is seen on the list.
              onDone={leave.back}
            />
            <Delete item={item} />
          </>
        ) : null}
      </View>
      {leave.sheet}
    </Screen>
  );
}

const styles = StyleSheet.create({
  form: { gap: 12 },
  centered: { textAlign: 'center' },
  hint: { marginTop: -4, marginHorizontal: spacing.md },
  payments: { ...floatingRow, borderRadius: radius.card },
  payment: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, paddingHorizontal: 14, paddingVertical: 10 },
  divided: { borderTopWidth: 1, borderTopColor: palette.surfacePressed },
});
