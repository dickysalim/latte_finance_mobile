import { Pressable, StyleSheet, View } from 'react-native';

import { palette, radius, spacing } from '@/theme';
import { ThemedText } from './themed-text';

type Props = { label: string; accessibilityLabel?: string; checked: boolean; onToggle: () => void };

export function Checkbox({ label, accessibilityLabel, checked, onToggle }: Props) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ checked }}
      aria-checked={checked}
      onPress={onToggle}
      hitSlop={8}
      style={styles.row}
    >
      <View style={[styles.check, checked && styles.checkOn]}>{checked ? <ThemedText style={styles.tick}>✓</ThemedText> : null}</View>
      <ThemedText variant="label">{label}</ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  check: { width: 22, height: 22, alignItems: 'center', justifyContent: 'center', borderRadius: radius.md / 2, borderWidth: 1, borderColor: palette.borderStrong, backgroundColor: palette.surface },
  checkOn: { backgroundColor: palette.brand, borderColor: palette.brand },
  tick: { fontSize: 14, lineHeight: 18, color: palette.onBrand },
});
