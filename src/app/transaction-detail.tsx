import { useLocalSearchParams, type Href } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { deleteTransaction, getTransaction, listAccounts, listCategories, listMembers, onAccountsChanged, updateTransaction, type Account, type CategoryGroup, type Transaction, type TransactionChange } from '@/api';
import { BackButton } from '@/components/back-button';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/button';
import { DeleteLink } from '@/components/delete-link';
import { AccountRoute } from '@/components/form/account-route';
import { DateLine } from '@/components/form/date-line';
import { FixedLine, LineCard, NumberLine, PickLine, SwitchLine, TypedLine } from '@/components/form/lines';
import { AccountMark, AccountPanel, CategoryPanel, findCategory } from '@/components/form/pickers';
import { GroupIcon } from '@/components/group-icon';
import { ChevronIcon } from '@/components/icons';
import { useLeaveGuard } from '@/lib/useLeaveGuard';
import { LimitWarning } from '@/components/limit-warning';
import { CalculatorPanel, shownNumber } from '@/components/money-field';
import { Notice } from '@/components/notice';
import { PanelHeader } from '@/components/panel-header';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { TypePill } from '@/components/type-pill';
import { spendWarning } from '@/lib/cardLimit';
import { displayName } from '@/lib/displayName';
import { isMoneyIn, kindOf } from '@/lib/history';
import { formatNumber } from '@/lib/money';
import { useLoaded } from '@/lib/useLoaded';
import { useRouter } from '@/lib/useRouter';
import { useSubmit } from '@/lib/useSubmit';
import { palette, spacing } from '@/theme';

type Data = { item: Transaction; createdBy: string; accounts: Account[]; groups: CategoryGroup[] };

/** One transaction, read and changed on the same page (stories 26, 27): tap a value, then one Save for all changes. */
export default function TransactionScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const load = async (): Promise<Data> => {
    const [item, members, accounts, groups] = await Promise.all([getTransaction(id!), listMembers(), listAccounts(), listCategories()]);
    if (!item) throw new Error('not found');
    const member = members.find((m) => m.user_id === item.created_by);
    return { item, accounts, groups, createdBy: member ? displayName(member.name) : 'Former member' };
  };
  const { data, failed, retry } = useLoaded(load, onAccountsChanged);
  // What was saved elsewhere starts the page again from it.
  if (data) return <Page key={JSON.stringify(data.item)} {...data} />;
  return (
    <Screen align="top">
      <PanelHeader title="Transaction" left={<BackButton />} />
      {failed ? (
        <>
          <Notice tone="error">Could not load this transaction. Please try again.</Notice>
          <Button title="Try again" variant="secondary" onPress={retry} />
        </>
      ) : (
        <ActivityIndicator color={palette.brand} />
      )}
    </Screen>
  );
}

/** The fields that can be changed, as they are held while changing them. */
function draftOf(item: Transaction) {
  return {
    amount: String(item.amount),
    name: item.name,
    date: item.date,
    description: item.description,
    categoryId: item.category_id,
    accountId: item.account_id,
    vendor: item.vendor_name,
    receipt: item.receipt_id === '-' ? '' : item.receipt_id,
    term: item.installment_term ? String(item.installment_term) : '',
    hidden: item.exclude_from_pnl,
    flagged: item.flagged,
  };
}
type Draft = ReturnType<typeof draftOf>;

function Page({ item, createdBy, accounts, groups }: Data) {
  const router = useRouter();
  const saved = draftOf(item);
  const [draft, setDraft] = useState(saved);
  const [picking, setPicking] = useState<'category' | 'account' | null>(null);
  const { errors, notice, busy, submit, clear } = useSubmit('Could not save. Please try again.');

  const kind = item.type === 'expense' || item.type === 'income' ? item.type : null;
  const transfer = kindOf(item) === 'transfer';
  const account = accounts.find((a) => a.id === draft.accountId);
  const installments = item.type === 'expense' && account?.type === 'credit_card';
  const months = installments ? Number(draft.term || 0) : 0;
  // What would be sent: only what differs, so a deleted account or category it still has is left alone.
  const change: TransactionChange = {
    ...(Number(draft.amount) !== item.amount && { amount: Number(draft.amount) }),
    ...(draft.name.trim() !== item.name && { name: draft.name.trim() }),
    ...(draft.description.trim() !== item.description && { description: draft.description.trim() }),
    ...(draft.date !== item.date && { date: draft.date }),
    ...(draft.categoryId !== item.category_id && { category_id: draft.categoryId! }),
    ...(draft.accountId !== item.account_id && { account_id: draft.accountId }),
    ...(draft.flagged !== item.flagged && { flagged: draft.flagged }),
    ...(draft.hidden !== item.exclude_from_pnl && { exclude_from_pnl: draft.hidden }),
    ...(months !== item.installment_term && { installment_term: months }),
    ...(kind && draft.vendor.trim() !== item.vendor_name && { vendor_name: draft.vendor.trim() }),
    ...(item.type === 'expense' && draft.receipt.trim() !== saved.receipt && { receipt_id: draft.receipt.trim() }),
  };
  const dirty = Object.keys(change).length > 0;
  const differs = (field: keyof TransactionChange) => field in change;
  const set = <K extends keyof Draft>(key: K, field: string) => clear(field, (value: Draft[K]) => setDraft((d) => ({ ...d, [key]: value })));

  const leave = useLeaveGuard(dirty);

  const save = () =>
    submit(
      {
        amount: Number(draft.amount) > 0 ? undefined : 'Enter the amount',
        name: draft.name.trim() ? undefined : 'Enter a name',
        category_id: kind && !draft.categoryId ? 'Choose a category' : undefined,
        account_id: transfer && draft.accountId === item.other_account_id ? 'Choose two different accounts' : undefined,
      },
      async () => {
        await updateTransaction(item.id, change);
        leave.done();
      },
    );

  // A category or account since deleted is still read from the record.
  const category =
    findCategory(groups, draft.categoryId) ??
    (item.category_name ? { name: item.category_name, icon: item.category_icon ?? '🏷️', color: item.group_color ?? palette.border, group: item.group_name ?? '' } : null);
  const accountName = account?.name ?? item.account_name;
  // What it already took from a card is in the card's balance: only what is added to it can bring it over.
  const added = draft.accountId === item.account_id ? Number(draft.amount) - item.amount : Number(draft.amount);
  const warning = isMoneyIn(item) ? null : spendWarning(account, added);

  // From the saved side, the money's direction: an incoming leg is opened from its outgoing one.
  const sign = transfer ? '' : isMoneyIn(item) ? '+' : '-';
  const tone = transfer ? palette.transfer : isMoneyIn(item) ? palette.success : palette.error;
  // As typed, to the cent: this is the figure being changed.
  const money = draft.amount === '' ? '' : `${sign}Rp ${formatNumber(Number(draft.amount))}`;
  const receiptThere = saved.receipt !== '' && !differs('receipt_id');

  return (
    <Screen
      align="top"
      footer={
        <>
          {warning && dirty ? <LimitWarning {...warning} /> : null}
          {notice ? <Notice tone="error">{notice}</Notice> : null}
          {/* Its room is kept, so nothing moves when it comes. */}
          {dirty ? <Button title="Save changes" loading={busy} onPress={() => void save()} /> : <View style={styles.room} />}
        </>
      }
    >
      <PageHeader title="Transaction" onBack={leave.back} undo={dirty ? { title: 'Undo all', onPress: () => setDraft(saved) } : null} />
      <View style={styles.page}>
        <View style={styles.type}>
          <TypePill type={item.type} />
        </View>
        <ThemedText variant="caption" style={styles.hint}>
          Tap a value to change it
        </ThemedText>
        {transfer ? (
          <AccountRoute
            from={{ name: accountName, icon: account?.icon, error: errors.account_id, changed: differs('account_id'), onPress: () => setPicking('account') }}
            to={{ name: item.other_account_name ?? '', icon: accounts.find((a) => a.id === item.other_account_id)?.icon }}
          />
        ) : null}
        <LineCard>
          <CalculatorPanel key="amount" value={draft.amount} onChange={set('amount', 'amount')}>
            {({ show }) => <NumberLine label="Amount" empty={draft.amount === ''} shown={money} color={tone} atStart changed={differs('amount')} error={errors.amount} onPress={show} />}
          </CalculatorPanel>
          <TypedLine key="name" label="Name" value={draft.name} onChangeText={set('name', 'name')} maxLength={100} placeholder="Add name" strong changed={differs('name')} error={errors.name} autoCapitalize="sentences" />
          <DateLine key="date" value={draft.date} onChange={set('date', 'date')} changed={differs('date')} error={errors.date} />
          <TypedLine key="description" label="Description" value={draft.description} onChangeText={set('description', 'description')} maxLength={500} placeholder="Add description" paragraphs height={96} changed={differs('description')} error={errors.description} />
        </LineCard>
        {transfer ? null : (
          <LineCard>
            {category ? (
              kind ? (
                <PickLine key="category" label="Category" value={category.name} tall changed={differs('category_id')} error={errors.category_id} onPress={() => setPicking('category')}>
                  <Named mark={<GroupIcon icon={category.icon} color={category.color} />} name={category.name} under={category.group} />
                </PickLine>
              ) : (
                <FixedLine key="category" label="Category" value={category.name} />
              )
            ) : null}
            <PickLine key="account" label="Account" value={accountName} tall changed={differs('account_id')} error={errors.account_id} onPress={() => setPicking('account')}>
              <Named mark={<AccountMark icon={account?.icon ?? 'wallet'} />} name={accountName} />
            </PickLine>
          </LineCard>
        )}
        <LineCard>
          {kind ? (
            <TypedLine key="vendor" label="Vendor" value={draft.vendor} onChangeText={set('vendor', 'vendor_name')} maxLength={100} placeholder="Add vendor" height={56} changed={differs('vendor_name')} error={errors.vendor_name} autoCapitalize="words" />
          ) : (
            <FixedLine key="vendor" label="Vendor" value={item.vendor_name || '-'} />
          )}
          {item.type === 'expense' ? (
            <TypedLine
              key="receipt"
              label="Receipt ID"
              value={draft.receipt}
              onChangeText={set('receipt', 'receipt_id')}
              maxLength={100}
              placeholder="Add receipt ID"
              height={56}
              changed={differs('receipt_id')}
              error={errors.receipt_id}
              autoCapitalize="none"
              autoCorrect={false}
              after={
                receiptThere ? (
                  <Pressable accessibilityRole="button" accessibilityLabel="Open receipt" onPress={() => router.push(`/manage/receipt-transactions?id=${encodeURIComponent(item.receipt_id)}` as Href)} hitSlop={12}>
                    <ChevronIcon color={palette.brand} direction="right" />
                  </Pressable>
                ) : null
              }
            />
          ) : null}
          {installments ? (
            <CalculatorPanel key="term" value={draft.term} onChange={set('term', 'installment_term')} whole>
              {({ show }) => <NumberLine label="Installments (months)" empty={draft.term === ''} shown={shownNumber(draft.term)} atStart changed={differs('installment_term')} error={errors.installment_term} onPress={show} />}
            </CalculatorPanel>
          ) : null}
        </LineCard>
        {item.type === 'expense' ? (
          <ThemedText variant="caption" style={styles.under}>
            Transactions with the same ID are one receipt.
          </ThemedText>
        ) : null}
        <LineCard>
          <SwitchLine key="hidden" label="Hidden from calculations" on={draft.hidden} changed={differs('exclude_from_pnl')} onToggle={() => setDraft((d) => ({ ...d, hidden: !d.hidden }))} />
          <SwitchLine key="flagged" label="Flagged" on={draft.flagged} changed={differs('flagged')} onToggle={() => setDraft((d) => ({ ...d, flagged: !d.flagged }))} />
          <FixedLine key="by" label="Created by" value={createdBy} />
          <FixedLine key="solms" label="Created via Solms" value={item.created_via_solms ? 'Yes' : 'No'} />
        </LineCard>
        <DeleteLink
          strong
          label="Delete Transaction"
          title={`Delete ${item.name}?`}
          message={transfer ? 'Both sides of the transfer go, and the balances move back. This cannot be undone.' : 'It leaves the history, and the balance moves back. This cannot be undone.'}
          fallback="Could not delete the transaction. Please try again."
          onDelete={async () => {
            await deleteTransaction(item.id);
            leave.done();
          }}
          onDone={leave.back}
        />
      </View>
      {kind ? <CategoryPanel open={picking === 'category'} groups={groups.filter((g) => g.type === kind)} value={draft.categoryId} onPick={set('categoryId', 'category_id')} onClose={() => setPicking(null)} /> : null}
      <AccountPanel open={picking === 'account'} accounts={accounts} value={draft.accountId} onPick={set('accountId', 'account_id')} onClose={() => setPicking(null)} />
      {leave.sheet}
    </Screen>
  );
}

function Named({ mark, name, under }: { mark: React.ReactNode; name: string; under?: string }) {
  return (
    <View style={styles.named}>
      {mark}
      <View style={styles.grow}>
        <ThemedText>{name}</ThemedText>
        {under ? <ThemedText variant="caption">{under}</ThemedText> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { gap: 12 },
  type: { alignItems: 'center' },
  hint: { textAlign: 'center', marginTop: -4 },
  under: { marginTop: -6, marginHorizontal: spacing.md },
  named: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  grow: { flex: 1, minWidth: 0 },
  room: { height: 48 },
});
