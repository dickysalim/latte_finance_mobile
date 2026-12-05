import { useLocalSearchParams, type Href } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Reanimated from 'react-native-reanimated';

import { deleteAccount, listAccounts, onAccountsChanged, updateAccount, type Account, type AccountUpdate } from '@/api';
import { AccountFacts } from '@/components/accounts/facts';
import { Figure } from '@/components/accounts/figure';
import { factLines, IconLine, NameLine } from '@/components/accounts/lines';
import { Button } from '@/components/button';
import { DeleteLink } from '@/components/delete-link';
import { FixedLine, LineCard } from '@/components/form/lines';
import { Notice } from '@/components/notice';
import { PageHeader } from '@/components/page-header';
import { Screen } from '@/components/screen';
import { SkeletonRows, StateCard } from '@/components/state-card';
import { ThemedText } from '@/components/themed-text';
import { accountProblems, type AccountField } from '@/lib/accountForm';
import type { AccountIconKey } from '@/lib/accountIcons';
import { owed } from '@/lib/cardLimit';
import { useFlash, flash, STAY } from '@/lib/flash';
import { reducedMotion } from '@/lib/motion';
import { useFields } from '@/lib/useFields';
import { useGoBack } from '@/lib/useGoBack';
import { useLeaveGuard } from '@/lib/useLeaveGuard';
import { useLoaded } from '@/lib/useLoaded';
import { useRouter } from '@/lib/useRouter';
import { useSubmit } from '@/lib/useSubmit';
import { floatingRow, fontFamily, palette, radius, spacing } from '@/theme';

const TYPES = { bank_account: 'Balance', credit_card: 'Credit Card', saving_account: 'Saving' };

/** One account (stories 17 and 36): what it holds, its facts edited in place, and deleting. The balance is changed on its own page. */
export default function AccountScreen() {
  const goBack = useGoBack();
  const { id } = useLocalSearchParams<{ id?: string }>();
  // Reads again after a change, so the balance shown here is the new one.
  const { data, failed, retry } = useLoaded(listAccounts, onAccountsChanged);
  const account = data?.find((a) => a.id === id);
  const said = useFlash();
  // What was saved starts the lines again from it.
  if (account) return <Page key={JSON.stringify(account)} account={account} said={said} />;
  return (
    <Screen align="top">
      <PageHeader title="Account" onBack={goBack} />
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

type Field = Exclude<AccountField, 'opening_balance'>;

const fieldsOf = (a: Account): Record<Field, string> => ({
  name: a.name,
  target_saving: a.target_saving ? String(a.target_saving) : '',
  credit_limit: String(a.credit_limit ?? ''),
  bill_day: a.bill_day ? String(a.bill_day) : '',
});

function Page({ account, said }: { account: Account; said: string }) {
  const router = useRouter();
  const { type } = account;
  const card = type === 'credit_card';
  // A card shows what is owed; the saved balance of a card is the negative of that.
  const holds = card ? owed(account) : account.balance;
  const saved = fieldsOf(account);
  const { values, setValues, set } = useFields<Field>(saved);
  const [icon, setIcon] = useState<AccountIconKey>(account.icon);
  const { errors, notice, busy, submit, clear } = useSubmit('Could not save the account. Please try again.', { account_name_taken: 'name' }, true);

  // Only what differs is sent.
  const changes: AccountUpdate = {
    ...(values.name.trim() !== account.name && { name: values.name.trim() }),
    ...(icon !== account.icon && { icon }),
    ...(type === 'saving_account' && values.target_saving !== saved.target_saving && { target_saving: Number(values.target_saving) }),
    ...(card && values.credit_limit !== saved.credit_limit && { credit_limit: Number(values.credit_limit) }),
    ...(card && values.bill_day !== saved.bill_day && { bill_day: Number(values.bill_day) }),
  };
  const dirty = Object.keys(changes).length > 0;
  const leave = useLeaveGuard(dirty);
  const edit = (field: Field) => clear(field, set(field));
  const facts = { type, values, errors, set: edit, changed: { name: 'name' in changes, target_saving: 'target_saving' in changes, credit_limit: 'credit_limit' in changes, bill_day: 'bill_day' in changes } };

  const save = () =>
    submit(accountProblems(type, values), async () => {
      await updateAccount(account.id, changes);
      flash('Changes saved.');
    });

  return (
    <Screen
      align="top"
      footer={
        <>
          {notice ? <Notice tone="error">{notice}</Notice> : null}
          {/* Its room is kept, so nothing moves when the button or a message comes. */}
          {dirty ? (
            <Button title="Save changes" loading={busy} onPress={() => void save()} />
          ) : (
            <Reanimated.View key={said} style={[styles.room, !!said && styles.said, !!said && !reducedMotion() && toast]} accessibilityLiveRegion="polite">
              {said ? <ThemedText style={styles.saidText}>{said}</ThemedText> : null}
            </Reanimated.View>
          )}
        </>
      }
    >
      <PageHeader
        title="Account"
        onBack={leave.back}
        undo={
          dirty
            ? {
                title: 'Undo',
                onPress: () => {
                  setValues(saved);
                  setIcon(account.icon);
                },
              }
            : null
        }
      />
      <View style={styles.page}>
        <View style={styles.balance}>
          <ThemedText variant="caption">{card ? 'Current amount spent' : 'Current balance'}</ThemedText>
          <Figure amount={holds} style={[styles.figure, ((card && holds > 0) || holds < 0) && styles.red]} />
          <AccountFacts account={account} />
          <Button title="Adjust balance" variant="secondary" compact onPress={() => router.push(`/account-adjust?id=${account.id}` as Href)} style={styles.adjust} />
        </View>
        <LineCard>
          <FixedLine key="type" label="Type" value={TYPES[type]} start />
          <IconLine key="icon" value={icon} onChange={setIcon} changed={'icon' in changes} />
          <NameLine key="name" {...facts} />
          {factLines(facts)}
        </LineCard>
        <DeleteLink
          strong
          label="Delete Account"
          title={`Delete ${account.name}?`}
          message="It leaves your accounts. What was recorded on it stays in the history. This cannot be undone."
          fallback="Could not delete the account. Please try again."
          onDelete={async () => {
            await deleteAccount(account.id);
            leave.done();
          }}
          onDone={leave.back}
        />
      </View>
      {leave.sheet}
    </Screen>
  );
}

/** The passing message comes up into place, and fades out over the last fifth of its stay. */
const toast = {
  animationName: { '0%': { opacity: 0, transform: [{ translateY: 4 }] }, '10%': { opacity: 1, transform: [{ translateY: 0 }] }, '80%': { opacity: 1, transform: [{ translateY: 0 }] }, '100%': { opacity: 0, transform: [{ translateY: 0 }] } },
  animationDuration: `${STAY}ms`,
  animationFillMode: 'both',
} as object;

const styles = StyleSheet.create({
  page: { gap: 12 },
  balance: { ...floatingRow, borderRadius: radius.card, alignItems: 'center', gap: 2, padding: spacing.md },
  figure: { fontFamily: fontFamily.headingSemiBold, fontSize: 32, lineHeight: 40, letterSpacing: -0.6, color: palette.textHeading, textAlign: 'center', fontVariant: ['tabular-nums'] },
  red: { color: palette.error },
  adjust: { marginTop: 10, borderRadius: radius.full, minHeight: 32, paddingHorizontal: 14 },
  room: { minHeight: 48, justifyContent: 'center' },
  said: { paddingHorizontal: spacing.md, borderRadius: radius.lg, backgroundColor: palette.brand },
  saidText: { fontSize: 13, color: palette.onBrand },
});
