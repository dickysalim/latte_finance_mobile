import { StyleSheet, View } from 'react-native';

import type { Account, AccountType } from '@/api';
import { cardLimit } from '@/lib/cardLimit';
import { compactRupiah, roundMoney } from '@/lib/money';
import { floatingRow, fontFamily, palette, radius } from '@/theme';
import { ThemedText } from '../themed-text';
import { Figure } from './figure';

const TITLES: Record<AccountType, string> = { bank_account: 'Total balance', credit_card: 'Total spent', saving_account: 'Total saved' };

/** What the accounts of one tab come to, added up from the list, with what is left of the limits on the cards' tab. */
export function TotalCard({ type, accounts }: { type: AccountType; accounts: Account[] }) {
  const cards = type === 'credit_card';
  const sum = (of: (a: Account) => number) => roundMoney(accounts.reduce((total, a) => total + of(a), 0));
  const total = sum((a) => (cards ? cardLimit(a).used : a.balance));
  const limit = cards ? sum((a) => a.credit_limit ?? 0) : 0;
  const left = roundMoney(limit - total);
  const noun = cards ? 'card' : 'account';
  const tone = left < 0 ? palette.error : left <= limit * 0.2 ? palette.warning : palette.textHint;
  return (
    <View style={styles.card}>
      <View>
        <ThemedText variant="rowTitle">{TITLES[type]}</ThemedText>
        <ThemedText style={styles.hint}>{`${accounts.length} ${noun}${accounts.length === 1 ? '' : 's'}`}</ThemedText>
      </View>
      <View style={styles.sum}>
        <Figure amount={total} style={[styles.figure, ((cards && total > 0) || total < 0) && styles.red]} />
        {cards ? <ThemedText style={[styles.hint, { color: tone }]}>{left < 0 ? `${compactRupiah(-left)} over the limits` : `${compactRupiah(left)} left of ${compactRupiah(limit)}`}</ThemedText> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { ...floatingRow, borderRadius: radius.card, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, minHeight: 74, padding: 14 },
  sum: { flexShrink: 1, alignItems: 'flex-end' },
  hint: { fontSize: 11, lineHeight: 16, color: palette.textHint },
  figure: { fontFamily: fontFamily.headingSemiBold, fontSize: 20, lineHeight: 26, letterSpacing: -0.4, color: palette.textHeading, textAlign: 'right', fontVariant: ['tabular-nums'] },
  red: { color: palette.error },
});
