import { Pressable, StyleSheet, View } from 'react-native';

import { palette, radius, spacing } from '@/theme';
import { ChevronIcon } from './icons';
import { ThemedText } from './themed-text';

type Props = {
  /** Page shown now, counted from 0. */
  page: number;
  pages: number;
  onChange: (page: number) => void;
};

/** Previous, "Page 1 of 3", Next. Draws nothing when everything fits on one page. */
export function Pager({ page, pages, onChange }: Props) {
  if (pages <= 1) return null;
  const button = (label: string, direction: 'left' | 'right', target: number) => {
    const disabled = target < 0 || target >= pages;
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPress={() => onChange(target)}
        style={[styles.button, disabled && styles.off]}
      >
        <ChevronIcon color={palette.textHeading} direction={direction} />
      </Pressable>
    );
  };

  return (
    <View style={styles.row}>
      {button('Previous page', 'left', page - 1)}
      <ThemedText variant="bodyStrong">{`Page ${page + 1} of ${pages}`}</ThemedText>
      {button('Next page', 'right', page + 1)}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.md },
  button: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: radius.full, borderWidth: 1, borderColor: palette.borderStrong, backgroundColor: palette.surface },
  off: { opacity: 0.35 },
});
