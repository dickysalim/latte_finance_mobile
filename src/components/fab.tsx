import { Pressable, StyleSheet } from 'react-native';

import { palette, radius } from '@/theme';
import { PlusIcon } from './icons';

/** The round + that floats above the tab bar. */
export function Fab({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => [styles.add, pressed && styles.pressed]}>
      <PlusIcon color={palette.onBrand} size={26} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  add: { width: 54, height: 54, alignItems: 'center', justifyContent: 'center', borderRadius: radius.full, backgroundColor: palette.brand, boxShadow: '0 6px 14px rgba(55, 31, 26, 0.35)' },
  pressed: { transform: [{ scale: 0.96 }] },
});
