import { StyleSheet, View } from 'react-native';

import type { Account } from '@/api';
import { cardLimit } from '@/lib/cardLimit';
import { compactRupiah } from '@/lib/money';
import { fontFamily, palette, radius } from '@/theme';
import { ThemedText } from '../themed-text';

/** What goes under an account's name or figure: a card's use of its limit and its bill day, or a saving's target. */
export function AccountFacts({ account }: { account: Account }) {
  if (account.type === 'credit_card') {
    const { limit, used, level, excess } = cardLimit(account);
    const tone = level === 'over' ? palette.error : level === 'near' ? palette.warning : palette.brand;
    return (
      <View style={styles.facts}>
        <Bar ratio={limit > 0 ? used / limit : 0} color={tone} />
        <View style={styles.pair}>
          <ThemedText style={styles.hint}>{`Limit ${compactRupiah(limit)}`}</ThemedText>
          <ThemedText style={styles.hint}>{account.bill_day ? `Bill day ${account.bill_day}` : 'Bill day unknown'}</ThemedText>
        </View>
        {level === 'ok' ? null : (
          <ThemedText style={[styles.hint, styles.warning, { color: tone }]}>{level === 'over' ? `⚠ Over the limit by ${compactRupiah(excess)}` : '⚠ Close to the limit'}</ThemedText>
        )}
      </View>
    );
  }
  const target = account.type === 'saving_account' ? (account.target_saving ?? 0) : 0;
  if (!(target > 0)) return null;
  return (
    <View style={styles.facts}>
      <Bar ratio={account.balance / target} color={palette.brand} />
      <ThemedText style={styles.hint}>{`Target ${compactRupiah(target)}`}</ThemedText>
    </View>
  );
}

function Bar({ ratio, color }: { ratio: number; color: string }) {
  return (
    <View style={styles.bar}>
      <View style={[styles.filled, { width: `${Math.min(1, Math.max(0, ratio)) * 100}%`, backgroundColor: color }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  facts: { alignSelf: 'stretch', gap: 4, marginTop: 4 },
  bar: { height: 4, borderRadius: radius.full, overflow: 'hidden', backgroundColor: palette.surfacePressed },
  filled: { height: 4, borderRadius: radius.full },
  pair: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', columnGap: 12, rowGap: 4 },
  hint: { fontSize: 11, lineHeight: 16, color: palette.textHint },
  warning: { fontFamily: fontFamily.bodySemiBold },
});
