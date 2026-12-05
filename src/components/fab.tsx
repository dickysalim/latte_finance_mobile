import { StyleSheet } from 'react-native';

import { palette, radius } from '@/theme';
import { PlusIcon } from './icons';
import { Press } from './motion';

/** The round + that floats above the tab bar. */
export function Fab({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Press accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={styles.add}>
      <PlusIcon color={palette.onBrand} size={26} />
    </Press>
  );
}

const styles = StyleSheet.create({
  add: { width: 54, height: 54, alignItems: 'center', justifyContent: 'center', borderRadius: radius.full, backgroundColor: palette.brand, boxShadow: '0 6px 14px rgba(55, 31, 26, 0.35)' },
});
