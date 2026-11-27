import { StyleSheet, View } from 'react-native';

import type { Account } from '@/api';
import { cardLimit } from '@/lib/cardLimit';
import { formatRupiah } from '@/lib/money';
import { palette, spacing } from '@/theme';
import { ProgressBar } from './progress-bar';
import { ThemedText } from './themed-text';

/** How much of a credit card's limit is used: the bar, the limit, and a warning when close or past. */
export function CardUsage({ account, note }: { account: Account; note?: string }) {
  const { limit, used, level, excess } = cardLimit(account);
  return (
    <View style={styles.usage}>
      <ProgressBar ratio={limit > 0 ? used / limit : 0} warn={level === 'near'} over={level === 'over'} />
      <View style={styles.row}>
        <ThemedText variant="caption">{`Limit ${formatRupiah(limit)}`}</ThemedText>
        {note ? <ThemedText variant="caption">{note}</ThemedText> : null}
      </View>
      {level === 'ok' ? null : (
        <ThemedText variant="label" style={level === 'over' ? styles.over : styles.near}>
          {level === 'over' ? `⚠ Over the limit by ${formatRupiah(excess)}` : '⚠ Close to the limit'}
        </ThemedText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  usage: { gap: spacing.xs },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.md },
  near: { color: palette.warning },
  over: { color: palette.error },
});
