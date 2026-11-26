import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { formatRupiah } from '@/lib/money';
import { spacing } from '@/theme';
import { ThemedText } from './themed-text';

type Props = { card: boolean; amount: number; /** The account's name, shown above a smaller label, where the page does not show it otherwise. */ owner?: string; children?: ReactNode };

/** The centred "Current Balance" figure; anything passed in sits under it. A card shows what is owed. */
export function BalanceBlock({ card, amount, owner, children }: Props) {
  const what = card ? 'Current Amount Spent' : 'Current Balance';
  return (
    <View style={styles.block}>
      {owner ? (
        <>
          <ThemedText variant="headline" style={styles.title}>
            {owner}
          </ThemedText>
          <ThemedText variant="caption">{what}</ThemedText>
        </>
      ) : (
        <ThemedText variant="label">{what}</ThemedText>
      )}
      <ThemedText variant="display">{formatRupiah(amount)}</ThemedText>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  block: { alignItems: 'center', paddingBottom: spacing.sm },
  title: { textAlign: 'center' },
});
