import { Pressable, StyleSheet } from 'react-native';

import { fontFamily, palette, radius, spacing } from '@/theme';
import { PlusIcon } from './icons';
import { ThemedText } from './themed-text';

/** The brown pill at the top right of a page header. */
export function AddButton({ label, title = 'Add', onPress }: { label: string; title?: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => [styles.add, pressed && styles.pressed]}>
      <PlusIcon color={palette.onBrand} size={16} />
      <ThemedText style={styles.text}>{title}</ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  add: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    height: 40,
    paddingHorizontal: spacing.md,
    borderRadius: radius.full,
    backgroundColor: palette.brand,
    boxShadow: '0 3px 8px rgba(55, 31, 26, 0.3)',
  },
  pressed: { opacity: 0.8 },
  text: { fontFamily: fontFamily.bodyMedium, fontSize: 15, color: palette.onBrand },
});
