import { StyleSheet, View } from 'react-native';

import type { Account } from '@/api';
import { owed } from '@/lib/cardLimit';
import { compactRupiah } from '@/lib/money';
import { palette } from '@/theme';
import { AccountMark } from '../form/pickers';
import { Press } from '../motion';
import { ThemedText } from '../themed-text';
import { AccountFacts } from './facts';

/** One account in the list card: its mark centred against the whole row, its name wrapping, and what it holds or owes. */
export function AccountRow({ account, onPress }: { account: Account; onPress: () => void }) {
  const figure = account.type === 'credit_card' ? owed(account) : account.balance;
  return (
    <Press feel="row" accessibilityRole="button" accessibilityLabel={`Account ${account.name}`} onPress={onPress} style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
      <AccountMark icon={account.icon} />
      <View style={styles.words}>
        <View style={styles.top}>
          <ThemedText variant="rowTitle" style={styles.name}>
            {account.name}
          </ThemedText>
          <ThemedText style={[styles.figure, figure < 0 && styles.below]}>{compactRupiah(figure)}</ThemedText>
        </View>
        <AccountFacts account={account} />
      </View>
    </Press>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 66, paddingHorizontal: 12, paddingVertical: 12 },
  pressed: { backgroundColor: palette.surfacePressed },
  words: { flex: 1, minWidth: 0 },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  name: { flex: 1, minWidth: 0 },
  figure: { fontSize: 14, lineHeight: 20, color: palette.textHeading, fontVariant: ['tabular-nums'] },
  below: { color: palette.error },
});
