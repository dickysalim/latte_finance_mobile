import { StyleSheet } from 'react-native';

import { palette, radius, spacing, type } from '@/theme';
import { PlusIcon } from './icons';
import { Press } from './motion';
import { ThemedText } from './themed-text';

/** The brown pill at the top right of a page header. */
export function AddButton({ label, title = 'Add', onPress }: { label: string; title?: string; onPress: () => void }) {
  return (
    <Press accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={styles.add}>
      <PlusIcon color={palette.onBrand} size={16} />
      <ThemedText style={styles.text}>{title}</ThemedText>
    </Press>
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
  text: { ...type.button, color: palette.onBrand },
});
