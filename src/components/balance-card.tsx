import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { formatRupiah } from '@/lib/money';
import { fontFamily, palette, radius, spacing } from '@/theme';
import { EyeIcon } from './icons';
import { ThemedText } from './themed-text';

/** The dark green card on Home. The eye hides the amount on the screen only. */
export function BalanceCard({ amount }: { amount: number }) {
  const [hidden, setHidden] = useState(false);
  return (
    <View style={styles.card}>
      <View style={styles.row}>
        <ThemedText style={styles.label}>Total Balance</ThemedText>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={hidden ? 'Show balance' : 'Hide balance'}
          hitSlop={10}
          onPress={() => setHidden((h) => !h)}
        >
          <EyeIcon color={palette.onBrandMuted} off={hidden} />
        </Pressable>
      </View>
      <ThemedText accessibilityLabel={hidden ? 'Balance hidden' : undefined} style={styles.amount}>
        {hidden ? 'Rp ••••••' : formatRupiah(amount)}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.sm,
    padding: spacing.lg,
    borderRadius: radius.lg + 4,
    borderCurve: 'continuous',
    backgroundColor: palette.brand,
  },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  label: { fontFamily: fontFamily.bodyMedium, fontSize: 15, color: palette.onBrandMuted },
  amount: { fontFamily: fontFamily.headingBold, fontSize: 38, lineHeight: 46, letterSpacing: -0.6, color: palette.onBrand },
});
