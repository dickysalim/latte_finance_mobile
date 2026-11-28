import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { adjustBalance, getSetting, listAccounts, listCategories, type Account, type CategoryGroup } from '@/api';
import { BackButton } from '@/components/back-button';
import { BalanceBlock } from '@/components/balance-block';
import { Button } from '@/components/button';
import { Checkbox } from '@/components/checkbox';
import { ChoicePills } from '@/components/choice-pills';
import { GroupIcon } from '@/components/group-icon';
import { MoneyField } from '@/components/money-field';
import { Notice } from '@/components/notice';
import { PanelHeader } from '@/components/panel-header';
import { Screen } from '@/components/screen';
import { SelectBox } from '@/components/select-box';
import { Sheet } from '@/components/sheet';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import { toFormProblem } from '@/lib/errors';
import { formatRupiah, roundMoney } from '@/lib/money';
import { palette, radius, spacing } from '@/theme';
import { useGoBack } from '@/lib/useGoBack';

/** A card's new figure can be typed either way round. */
const CARD_MODES = [
  { value: 'spent', label: 'Amount Spent' },
  { value: 'left', label: 'Limit Left' },
] as const;
type CardMode = (typeof CARD_MODES)[number]['value'];

/** Adjust Balance (story 24): the new amount, an optional category, name and description, and whether it stays out of the calculations. */
export default function AdjustBalanceScreen() {
  const goBack = useGoBack();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const [account, setAccount] = useState<Account | null>(null);
  const [groups, setGroups] = useState<CategoryGroup[]>([]);
  const [amount, setAmount] = useState('');
  const [mode, setMode] = useState<CardMode | null>(null);
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [picking, setPicking] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [hidden, setHidden] = useState(false);
  const [error, setError] = useState<string>();
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    Promise.all([listAccounts(), listCategories()])
      .then(([accounts, found]) => {
        if (!alive) return;
        const match = accounts.find((a) => a.id === id);
        if (!match) return setNotice('Account not found');
        setAccount(match);
        setGroups(found);
      })
      .catch(() => alive && setNotice('Could not load the account. Please try again.'));
    return () => {
      alive = false;
    };
  }, [id]);

  const card = account?.type === 'credit_card';
  const limit = account?.credit_limit ?? 0;
  // The saved balance of a card is the negative of what is spent; limit left = limit minus spent.
  const toBalance = (typed: string) => {
    if (!card) return Number(typed);
    return mode === 'left' ? roundMoney(Number(typed) - limit) : -Number(typed);
  };
  const delta = account && amount !== '' ? roundMoney(toBalance(amount) - account.balance) : 0;
  // The figure on screen: a card shows what is spent, which rises as the balance falls.
  const rises = card ? delta < 0 : delta > 0;
  const options = delta === 0 ? [] : groups.filter((g) => g.type === (delta > 0 ? 'income' : 'expense'));
  // A category only counts while it fits the direction of the change.
  const category = options.flatMap((g) => g.categories).find((c) => c.id === categoryId) ?? null;

  const iconOf = (c: { id: string; icon: string }) => <GroupIcon icon={c.icon} color={options.find((g) => g.categories.some((o) => o.id === c.id))!.color} size={32} />;

  async function save() {
    if (!account) return;
    setNotice(null);
    if (amount === '') return setError(card && !mode ? 'Choose Amount Spent or Limit Left first' : 'Enter an amount, 0 or more');
    if (mode === 'left' && Number(amount) > limit) return setError('Cannot be more than the card limit');
    setBusy(true);
    try {
      // Read the balance again so a retry after a lost reply cannot adjust twice.
      const [list, setting] = await Promise.all([listAccounts(), getSetting()]);
      const current = list.find((a) => a.id === account.id)?.balance ?? account.balance;
      const change = roundMoney(toBalance(amount) - current);
      if (change !== 0) await adjustBalance(account.id, change, setting.timezone, {
        // Left out when empty: the worker fills in the defaults.
        name: name.trim() || undefined,
        description: description.trim() || undefined,
        category_id: category?.id,
        exclude_from_pnl: hidden,
      });
      goBack();
    } catch (e) {
      setNotice(toFormProblem(e).message ?? 'Could not adjust the balance. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  const pick = (next: string | null) => {
    setCategoryId(next);
    setPicking(false);
  };

  return (
    <Screen
      align="top"
      footer={
        <>
          {notice ? <Notice tone="error">{notice}</Notice> : null}
          {account ? <Button title="Save Adjustment" loading={busy} disabled={amount !== '' && delta === 0} onPress={() => void save()} /> : null}
        </>
      }
    >
      <PanelHeader title="Adjust Balance" left={<BackButton />} />
      {!account ? (
        notice ? null : <ActivityIndicator color={palette.brand} />
      ) : (
        <>
          <BalanceBlock owner={account.name} card={card} amount={card ? Math.max(0, -account.balance) : account.balance}>
            {/* Always there, blank until there is a change, so nothing below moves when it appears. */}
            <ThemedText variant="bodyStrong" style={{ color: delta > 0 ? palette.success : palette.error }}>
              {delta === 0 ? ' ' : `${rises ? '▲ +' : '▼ -'}${formatRupiah(Math.abs(delta))}`}
            </ThemedText>
          </BalanceBlock>
          {card ? (
            <ChoicePills
              label="Enter as"
              options={CARD_MODES}
              value={mode}
              onChange={(next) => {
                // The same figure means something else the other way round, so it starts empty again.
                if (next !== mode) setAmount('');
                setMode(next);
                setError(undefined);
              }}
            />
          ) : null}
          {/* One group: the field's reserved hint line is the whole gap down to Category. */}
          <View style={styles.amountGroup}>
            <MoneyField
              label={!card ? 'New balance (Rp)' : mode === 'spent' ? 'New amount spent (Rp)' : mode === 'left' ? 'New limit left (Rp)' : 'New amount (Rp)'}
              value={amount}
              onChange={(t) => {
                setAmount(t);
                setError(undefined);
              }}
              error={error}
              disabled={card && !mode}
              hint={card && !mode ? 'Choose Amount Spent or Limit Left first.' : mode === 'left' ? `Card limit ${formatRupiah(limit)}.` : ' '}
            />
            <SelectBox
              label="Category"
              text={category?.name ?? 'No category'}
              icon={category ? iconOf(category) : undefined}
              hint={delta === 0 ? 'Enter a new amount first.' : 'Optional.'}
              disabled={delta === 0}
              onPress={() => setPicking(true)}
            />
          </View>
          <TextField label="Name (optional)" value={name} onChangeText={setName} maxLength={100} counter />
          <TextField label="Description (optional)" value={description} onChangeText={setDescription} maxLength={500} counter multiline />
          {picking ? (
            <Sheet title="Category" onClose={() => setPicking(false)}>
              <ScrollView>
                <Choice label="No category" selected={!category} onPress={() => pick(null)} />
                {options.map((g) => [
                  <ThemedText key={g.id} variant="caption" style={styles.group}>
                    {g.name}
                  </ThemedText>,
                  ...g.categories.map((c) => <Choice key={c.id} label={c.name} icon={iconOf(c)} selected={c.id === category?.id} onPress={() => pick(c.id)} />),
                ])}
              </ScrollView>
            </Sheet>
          ) : null}
          <Checkbox label="Hide from calculations" checked={hidden} onToggle={() => setHidden((h) => !h)} />
          <ThemedText variant="caption">Hidden adjustments still change the balance, but are left out of profit and loss and budgets.</ThemedText>
        </>
      )}
    </Screen>
  );
}

function Choice({ label, icon, selected, onPress }: { label: string; icon?: ReactNode; selected: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected }} onPress={onPress} style={[styles.choice, selected && styles.choiceOn]}>
      {icon}
      <ThemedText variant="bodyStrong">{label}</ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  amountGroup: { gap: spacing.xs },
  group: { paddingHorizontal: spacing.sm, paddingTop: spacing.md },
  choice: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.sm, borderRadius: radius.md },
  choiceOn: { backgroundColor: palette.appBorder },
});
