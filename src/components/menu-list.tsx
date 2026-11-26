import { useRouter, type Href } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { palette, radius, spacing } from '@/theme';
import { ChevronIcon } from './icons';
import { ThemedText } from './themed-text';

/** A card of rows, each opening its page under /manage. */
export function MenuList({ items }: { items: readonly { key: string; label: string }[] }) {
  const router = useRouter();

  return (
    <View style={styles.menu}>
      {items.map((item, index) => (
        <Pressable
          key={item.key}
          accessibilityRole="button"
          accessibilityLabel={item.label}
          onPress={() => router.push(`/manage/${item.key}` as Href)}
          style={({ pressed }) => [styles.row, index > 0 && styles.rowLine, pressed && styles.rowPressed]}
        >
          <ThemedText variant="bodyStrong">{item.label}</ThemedText>
          <ChevronIcon color={palette.textHint} direction="right" />
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  menu: {
    overflow: 'hidden',
    borderRadius: radius.lg + 4,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: palette.appBorder,
    backgroundColor: palette.surface,
  },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 56, paddingHorizontal: spacing.lg },
  rowLine: { borderTopWidth: 1, borderTopColor: palette.appBorder },
  rowPressed: { backgroundColor: palette.surfacePressed },
});
