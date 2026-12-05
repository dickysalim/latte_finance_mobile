import { type Href } from 'expo-router';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { floatingRow, palette, radius, spacing } from '@/theme';
import { ChevronIcon } from './icons';
import { Press } from './motion';
import { ThemedText } from './themed-text';
import { useRouter } from '@/lib/useRouter';

/** One floating card of rows, each opening its page under /manage. A row may have an icon in front. */
export function MenuList<K extends string>({ items, icon }: { items: readonly { key: K; label: string }[]; icon?: (key: K) => ReactNode }) {
  const router = useRouter();

  return (
    <View style={styles.menu}>
      {items.map((item, index) => (
        <Press
          feel="row"
          key={item.key}
          accessibilityRole="button"
          accessibilityLabel={item.label}
          onPress={() => router.push(`/manage/${item.key}` as Href)}
          style={({ pressed }) => [styles.row, index > 0 && styles.rowLine, pressed && styles.rowPressed]}
        >
          <View style={styles.name}>
            {icon ? <View style={styles.icon}>{icon(item.key)}</View> : null}
            <ThemedText variant="rowTitle">{item.label}</ThemedText>
          </View>
          <ChevronIcon color={palette.textHint} direction="right" />
        </Press>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  // Clips the pressed tint to the rounded corners; the card's own shadow is drawn outside and stays.
  menu: { ...floatingRow, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 56, paddingHorizontal: spacing.lg },
  rowLine: { borderTopWidth: 1, borderTopColor: palette.appBorder },
  rowPressed: { backgroundColor: palette.surfacePressed },
  name: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  icon: { width: 36, height: 36, borderRadius: radius.full, alignItems: 'center', justifyContent: 'center', backgroundColor: palette.appBorder },
});
