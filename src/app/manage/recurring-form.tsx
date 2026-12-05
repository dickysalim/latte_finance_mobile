import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { createRecurring, deleteRecurring, listAccounts, listCategories, listRecurring, updateRecurring, type Account, type CategoryGroup, type Recurring } from '@/api';
import { AmountLine } from '@/components/accounts/lines';
import { BackButton } from '@/components/back-button';
import { ChoicePills } from '@/components/choice-pills';
import { DeleteLink } from '@/components/delete-link';
import { AccountLine, CategoryLine } from '@/components/form/choose';
import { DateLine } from '@/components/form/date-line';
import { FixedLine, LineCard, SwitchLine, TypedLine } from '@/components/form/lines';
import { LoadGate } from '@/components/load-gate';
import { PageHeader } from '@/components/page-header';
import { PanelHeader } from '@/components/panel-header';
import { FormFooter } from '@/components/plans/form-footer';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { longDate } from '@/lib/calendar';
import { spendWarning } from '@/lib/cardLimit';
import { householdToday } from '@/lib/dates';
import { formatRupiah } from '@/lib/money';
import { useDraft } from '@/lib/useDraft';
import { useLeaveGuard } from '@/lib/useLeaveGuard';
import { useSubmit } from '@/lib/useSubmit';
import { spacing } from '@/theme';

const KINDS = [
  { value: 'expense', label: 'Expense' },
  { value: 'income', label: 'Income' },
] as const;

type Data = { accounts: Account[]; groups: CategoryGroup[]; item?: Recurring; today: string };

/** Add a recurring bill or income, or change a saved one in place. An ended one is only read. */
export default function RecurringFormScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const load = async (): Promise<Data> => {
    const [accounts, groups, items, today] = await Promise.all([listAccounts(), listCategories(), id ? listRecurring() : [], householdToday()]);
    const item = items.find((r) => r.id === id);
    if (id && !item) throw new Error('not found');
    return { accounts, groups, item, today };
  };
  return (
    <LoadGate title="Recurring" load={load} problem="Could not load this page. Please try again.">
      {(data) => (data.item?.state === 'ended' ? <Ended {...data} item={data.item} /> : <Form {...data} />)}
    </LoadGate>
  );
}

function Delete({ item, onDelete, onDone }: { item: Recurring; onDelete?: () => void; onDone: () => void }) {
  return (
    <DeleteLink
      strong
      label="Delete Recurring"
      title={`Delete ${item.name}?`}
      message="Past payments stay in the history. This cannot be undone."
      fallback="Could not delete it. Please try again."
      onDelete={async () => {
        await deleteRecurring(item.id);
        onDelete?.();
      }}
      onDone={onDone}
    />
  );
}

function Ended({ item }: Data & { item: Recurring }) {
  const leave = useLeaveGuard(false);
  const lines: [string, string][] = [
    ['Name', item.name],
    ['Description', item.description || 'None'],
    ['Category', item.category_name],
    ['Account', item.account_name],
    ['Amount', item.amount ? formatRupiah(item.amount) : 'Varies'],
    ['Day', String(item.recurring_day)],
    ['Start date', longDate(item.start_date)],
    ['End date', longDate(item.end_date!)],
  ];
  return (
    <Screen align="top">
      <PanelHeader title="Recurring" left={<BackButton />} />
      <View style={styles.form}>
        <ThemedText variant="caption" style={styles.centered}>{`Ended ${longDate(item.end_date!)}. It cannot be changed.`}</ThemedText>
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

function Form({ accounts, groups, item, today }: Data) {
  const [kind, setKind] = useState<Recurring['kind']>(item?.kind ?? 'expense');
  const { draft, set, changed, dirty, reset } = useDraft({
    name: item?.name ?? '',
    description: item?.description ?? '',
    amount: item?.amount ? String(item.amount) : '',
    categoryId: item?.category_id ?? (null as string | null),
    accountId: item?.account_id ?? (null as string | null),
    day: item ? String(item.recurring_day) : '',
    auto: item?.auto_settle ?? false,
    start: item?.start_date ?? '',
    end: item?.end_date ?? '',
  });
  const leave = useLeaveGuard(!!item && dirty);
  const { errors, notice, busy, submit, clear } = useSubmit('Could not save. Please try again.', { recurring_name_taken: 'name' });
  const income = kind === 'income';
  const edit = <K extends keyof typeof draft>(key: K, field: string) => clear(field, set(key));
  // A card may go over its limit: this warns and does not stop.
  const warning = income ? null : spendWarning(accounts.find((a) => a.id === draft.accountId), Number(draft.amount));
  const times = item?.payment_count ?? 0;
  const guide = item?.average_amount ? `Varies · about ${formatRupiah(item.average_amount)}` : 'Leave empty if it varies';

  const save = () =>
    submit(
      {
        name: draft.name.trim() ? undefined : 'Enter a name',
        category_id: draft.categoryId ? undefined : 'Choose a category',
        account_id: draft.accountId ? undefined : 'Choose an account',
        recurring_day: Number(draft.day) >= 1 && Number(draft.day) <= 31 ? undefined : 'Day must be 1 to 31',
        start_date: draft.start ? undefined : 'Choose the start date',
        end_date: draft.end && draft.end < draft.start ? 'Cannot be before the start date' : undefined,
      },
      async () => {
        const input = {
          name: draft.name.trim(),
          description: draft.description.trim(),
          recurring_day: Number(draft.day),
          amount: Number(draft.amount || 0),
          category_id: draft.categoryId!,
          account_id: draft.accountId!,
          auto_settle: draft.auto,
          start_date: draft.start,
          end_date: draft.end || null,
        };
        await (item ? updateRecurring(item.id, input) : createRecurring(input));
        leave.done();
      },
    );

  const title = item ? 'Recurring' : 'Add Recurring';
  const mark = (key: keyof typeof draft) => !!item && changed(key);
  return (
    <Screen align="top" footer={<FormFooter add={item ? undefined : 'Add Recurring'} dirty={dirty} busy={busy} notice={notice} warning={warning} onSave={() => void save()} />}>
      <PageHeader title={title} onBack={leave.back} undo={item && dirty ? { title: 'Undo all', onPress: reset } : null} />
      <View style={styles.form}>
        {/* A bill cannot become an income, so the choice is only there when adding. */}
        {item ? null : (
          <ChoicePills
            options={KINDS}
            value={kind}
            equal
            onChange={(next) => {
              setKind(next);
              set('categoryId')(null);
            }}
          />
        )}
        <LineCard>
          <TypedLine key="name" label="Name" value={draft.name} onChangeText={edit('name', 'name')} error={errors.name} changed={mark('name')} maxLength={100} placeholder="Add name" autoCapitalize="words" />
          <TypedLine key="description" label="Description" value={draft.description} onChangeText={edit('description', 'description')} error={errors.description} changed={mark('description')} maxLength={500} placeholder="Optional" paragraphs height={96} />
          <CategoryLine key="category" label="Category" groups={groups.filter((g) => g.type === kind)} value={draft.categoryId} onChange={edit('categoryId', 'category_id')} error={errors.category_id} changed={mark('categoryId')} />
          <AccountLine key="account" label="Default account" accounts={accounts} value={draft.accountId} onChange={edit('accountId', 'account_id')} error={errors.account_id} changed={mark('accountId')} />
          <AmountLine key="amount" label="Amount" value={draft.amount} onChange={edit('amount', 'amount')} error={errors.amount} changed={mark('amount')} guide={guide} />
          <AmountLine key="day" label="Day of the month" value={draft.day} onChange={edit('day', 'recurring_day')} error={errors.recurring_day} changed={mark('day')} whole />
          <SwitchLine key="auto" label={income ? 'Arrives automatically' : 'Auto debit'} on={draft.auto} changed={mark('auto')} onToggle={() => set('auto')(!draft.auto)} />
          <DateLine short key="start" label="Start date" value={draft.start} onChange={edit('start', 'start_date')} error={errors.start_date} changed={mark('start')} future />
          <DateLine short
            key="end"
            label="End date"
            value={draft.end}
            onChange={edit('end', 'end_date')}
            error={errors.end_date}
            changed={mark('end')}
            empty={item ? 'End recurring' : 'Optional'}
            future
            min={draft.start || undefined}
            confirm={item && !item.end_date ? { from: today, title: (day) => `End on ${longDate(day)}` } : undefined}
          />
        </LineCard>
        {item && !item.amount && times > 0 ? <ThemedText variant="caption" style={styles.hint}>{`${times} ${income ? 'received' : 'paid'} so far.`}</ThemedText> : null}
        {/* Only while adding: a saved end date is changed, not removed. */}
        {!item && draft.end ? (
          <Pressable accessibilityRole="button" accessibilityLabel="Remove end date" onPress={() => set('end')('')} hitSlop={8}>
            <ThemedText variant="caption" style={[styles.hint, styles.link]}>
              Remove end date
            </ThemedText>
          </Pressable>
        ) : null}
        {item ? <Delete item={item} onDelete={leave.done} onDone={leave.back} /> : null}
      </View>
      {leave.sheet}
    </Screen>
  );
}

const styles = StyleSheet.create({
  form: { gap: 12 },
  centered: { textAlign: 'center' },
  hint: { marginTop: -4, marginHorizontal: spacing.md },
  link: { textDecorationLine: 'underline' },
});
