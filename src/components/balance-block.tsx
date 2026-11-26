import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { formatRupiah } from '@/lib/money';
import { spacing } from '@/theme';
import { ThemedText } from './themed-text';

/** The centred "Current Balance" figure; anything passed in sits under it. A card shows what is owed. */
export function BalanceBlock({ card, amount, children }: { card: boolean; amount: number; children?: ReactNode }) {
  return (
    <View style={styles.block}>
      <ThemedText variant="label">{card ? 'Current Amount Owed' : 'Current Balance'}</ThemedText>
      <ThemedText variant="display">{formatRupiah(amount)}</ThemedText>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  block: { alignItems: 'center', gap: spacing.xs, paddingVertical: spacing.sm },
});
