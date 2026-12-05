import { StyleSheet, View } from 'react-native';

import { fontFamily, palette, radius, spacing } from '@/theme';
import { Press } from './motion';
import { ThemedText } from './themed-text';

type Props<T extends string> = {
  label?: string;
  options: readonly { value: T; label: string }[];
  /** null: nothing chosen yet. */
  value: T | null;
  onChange: (value: T) => void;
  /** Pills of the same width, whatever their words. */
  equal?: boolean;
};

/** One choice out of a few, as pills in a row. */
export function ChoicePills<T extends string>({ label, options, value, onChange, equal }: Props<T>) {
  return (
    <View style={styles.field}>
      {label ? <ThemedText variant="label">{label}</ThemedText> : null}
      <View style={styles.row} accessibilityRole="tablist">
        {options.map((o) => {
          const selected = o.value === value;
          return (
            <Press
              feel="row"
              key={o.value}
              accessibilityRole="tab"
              accessibilityLabel={o.label}
              accessibilityState={{ selected }}
              onPress={() => onChange(o.value)}
              style={[styles.pill, equal && styles.equal, selected && styles.pillOn]}
            >
              <ThemedText style={[styles.text, selected && styles.textOn]}>{o.label}</ThemedText>
            </Press>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: spacing.xs },
  row: { flexDirection: 'row', padding: 4, gap: 4, borderRadius: radius.full, backgroundColor: palette.appBorder },
  pill: { flexGrow: 1, flexShrink: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: spacing.sm, paddingHorizontal: spacing.sm, borderRadius: radius.full },
  equal: { flex: 1, paddingHorizontal: 0 },
  pillOn: { backgroundColor: palette.surface, boxShadow: '0 1px 4px rgba(0, 0, 0, 0.12)' },
  text: { fontFamily: fontFamily.bodyMedium, fontSize: 14, textAlign: 'center', color: palette.textMuted },
  textOn: { color: palette.textHeading },
});
