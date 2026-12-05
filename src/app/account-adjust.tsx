import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { adjustBalance, getSetting, listAccounts, listCategories, type Account, type CategoryGroup } from '@/api';
import { Figure } from '@/components/accounts/figure';
import { AmountLine } from '@/components/accounts/lines';
import { Button } from '@/components/button';
import { ChoicePills } from '@/components/choice-pills';
import { LineCard, PickLine, SwitchLine, TypedLine } from '@/components/form/lines';
import { AccountMark, CategoryPanel, findCategory } from '@/components/form/pickers';
import { GroupIcon } from '@/components/group-icon';
import { Notice } from '@/components/notice';
import { PageHeader } from '@/components/page-header';
import { Screen } from '@/components/screen';
import { SkeletonRows, StateCard } from '@/components/state-card';
import { ThemedText } from '@/components/themed-text';
import { owed } from '@/lib/cardLimit';
import { toFormProblem } from '@/lib/errors';
import { flash } from '@/lib/flash';
import { formatRupiah, roundMoney } from '@/lib/money';
import { useGoBack } from '@/lib/useGoBack';
import { useLoaded } from '@/lib/useLoaded';
import { floatingRow, fontFamily, palette, radius, spacing } from '@/theme';

/** A card's new figure can be typed either way round. */
const CARD_MODES = [
  { value: 'spent', label: 'Amount Spent' },
  { value: 'left', label: 'Limit Left' },
] as const;
type CardMode = (typeof CARD_MODES)[number]['value'];

type Data = { accounts: Account[]; groups: CategoryGroup[] };
const load = async (): Promise<Data> => {
  const [accounts, groups] = await Promise.all([listAccounts(), listCategories()]);
  return { accounts, groups };
};

/** Adjust Balance (story 24): the new amount, an optional category, name and description, and whether it stays out of the calculations. */
export default function AdjustBalanceScreen() {
  const goBack = useGoBack();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { data, failed, retry } = useLoaded(load);
  const account = data?.accounts.find((a) => a.id === id);
  if (data && account) return <Form account={account} groups={data.groups} />;
  return (
    <Screen align="top">
      <PageHeader title="Adjust Balance" onBack={goBack} />
      {data ? (
        <StateCard title="Account not found" />
      ) : failed ? (
        <StateCard title="Could not load the account" text="Check the connection and try again." onRetry={retry} />
      ) : (
        <SkeletonRows />
      )}
    </Screen>
  );
}

function Form({ account, groups }: { account: Account; groups: CategoryGroup[] }) {
  const goBack = useGoBack();
  const [amount, setAmount] = useState('');
  const [mode, setMode] = useState<CardMode | null>(null);
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [picking, setPicking] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [hidden, setHidden] = useState(true);
  const [error, setError] = useState<string>();
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const card = account.type === 'credit_card';
  const limit = account.credit_limit ?? 0;
  const holds = card ? owed(account) : account.balance;
  const waiting = card && !mode;
  // The saved balance of a card is the negative of what is spent; limit left = limit minus spent.
  const toBalance = (typed: string) => {
    if (!card) return Number(typed);
    return mode === 'left' ? roundMoney(Number(typed) - limit) : -Number(typed);
  };
  const tooMuch = mode === 'left' && Number(amount) > limit;
  const delta = amount === '' ? 0 : roundMoney(toBalance(amount) - account.balance);
  // The figure on screen: a card shows what is spent, which rises as the balance falls.
  const rises = card ? delta < 0 : delta > 0;
  const options = delta === 0 ? [] : groups.filter((g) => g.type === (delta > 0 ? 'income' : 'expense'));
  // A category only counts while it fits the direction of the change.
  const category = findCategory(options, categoryId);

  async function save() {
    setNotice(null);
    if (amount === '') return setError(waiting ? 'Choose Amount Spent or Limit Left first' : 'Enter an amount, 0 or more');
    if (tooMuch) return setError('Cannot be more than the card limit');
    setBusy(true);
    try {
      // Read the balance again so a retry after a lost reply cannot adjust twice.
      const [list, setting] = await Promise.all([listAccounts(), getSetting()]);
      const current = list.find((a) => a.id === account.id)?.balance ?? account.balance;
      const change = roundMoney(toBalance(amount) - current);
      if (change !== 0) {
        await adjustBalance(account.id, change, setting.timezone, {
          // Left out when empty: the worker fills in the defaults.
          name: name.trim() || undefined,
          description: description.trim() || undefined,
          category_id: category ? categoryId! : undefined,
          exclude_from_pnl: hidden,
        });
        flash('Balance adjusted.');
      }
      goBack();
    } catch (e) {
      setNotice(toFormProblem(e).message ?? 'Could not adjust the balance. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  const label = card ? 'New amount' : 'New balance';
  return (
    <Screen
      align="top"
      footer={
        <>
          {notice ? <Notice tone="error">{notice}</Notice> : null}
          <Button title="Save Adjustment" loading={busy} disabled={amount !== '' && delta === 0} onPress={() => void save()} />
        </>
      }
    >
      <PageHeader title="Adjust Balance" onBack={goBack} />
      <View style={styles.page}>
        <View style={styles.balance}>
          <View style={styles.owner}>
            <AccountMark icon={account.icon} size={30} />
            <ThemedText variant="rowTitle">{account.name}</ThemedText>
          </View>
          <ThemedText variant="caption">{card ? 'Current amount spent' : 'Current balance'}</ThemedText>
          <Figure amount={holds} style={[styles.figure, ((card && holds > 0) || holds < 0) && styles.red]} />
          {/* Always there, blank until there is a change, so nothing below moves when it appears. */}
          <ThemedText style={[styles.delta, { color: delta > 0 ? palette.success : palette.error }]}>
            {delta === 0 || tooMuch ? ' ' : `${rises ? '▲ +' : '▼ -'}${formatRupiah(Math.abs(delta))}`}
          </ThemedText>
        </View>
        {card ? (
          <ChoicePills
            options={CARD_MODES}
            value={mode}
            equal
            onChange={(next) => {
              // The same figure means something else the other way round, so it starts empty again.
              if (next !== mode) setAmount('');
              setMode(next);
              setError(undefined);
            }}
          />
        ) : null}
        <LineCard>
          {waiting ? (
            <PickLine key="amount" label={label} value="Choose a type above" empty disabled error={error} onPress={() => {}} />
          ) : (
            <AmountLine
              key="amount"
              label={label}
              value={amount}
              error={error}
              onChange={(next) => {
                setAmount(next);
                setError(undefined);
              }}
            />
          )}
          <PickLine key="category" label="Category" optional value={category?.name ?? (delta === 0 ? 'Enter amount first' : 'No category')} empty={!category} disabled={delta === 0} onPress={() => setPicking(true)}>
            {category ? (
              <View style={styles.owner}>
                <GroupIcon icon={category.icon} color={category.color} size={28} />
                <ThemedText>{category.name}</ThemedText>
              </View>
            ) : undefined}
          </PickLine>
          <TypedLine key="name" label="Name" optional value={name} onChangeText={setName} maxLength={100} placeholder="Balance adjustment" autoCapitalize="sentences" />
          <TypedLine key="description" label="Description" optional value={description} onChangeText={setDescription} maxLength={500} placeholder="Manual balance adjustment" paragraphs height={96} />
        </LineCard>
        {mode === 'left' ? (
          <ThemedText variant="caption" style={styles.hint}>{`Card limit ${formatRupiah(limit)}.`}</ThemedText>
        ) : null}
        <LineCard>
          <SwitchLine key="hide" strong label="Hide from calculations" on={hidden} onToggle={() => setHidden((h) => !h)} />
        </LineCard>
        <ThemedText variant="caption" style={styles.hint}>
          Hidden adjustments still change the balance, but are left out of profit and loss and budgets.
        </ThemedText>
      </View>
      <CategoryPanel open={picking} groups={options} value={category ? categoryId : null} onPick={setCategoryId} none={{ label: 'No category', onPick: () => setCategoryId(null) }} onClose={() => setPicking(false)} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  page: { gap: 12 },
  balance: { ...floatingRow, borderRadius: radius.card, alignItems: 'center', gap: 2, padding: spacing.md },
  owner: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingBottom: 2 },
  figure: { fontFamily: fontFamily.headingSemiBold, fontSize: 32, lineHeight: 40, letterSpacing: -0.6, color: palette.textHeading, textAlign: 'center', fontVariant: ['tabular-nums'] },
  red: { color: palette.error },
  delta: { fontFamily: fontFamily.bodySemiBold, fontSize: 12, lineHeight: 20 },
  hint: { marginTop: -4, marginHorizontal: spacing.xs },
});
