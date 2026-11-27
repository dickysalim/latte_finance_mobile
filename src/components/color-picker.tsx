import { Pressable, StyleSheet, View } from 'react-native';

import { GROUP_COLORS } from '@/lib/groupStyle';
import { palette, radius, spacing } from '@/theme';

const HUES = 12;
const COLUMNS = 6;

/** Two blocks of six hues. In each, a column is one hue running from light to deep. */
const BLOCKS = [0, COLUMNS].map((first) =>
  Array.from({ length: GROUP_COLORS.length / HUES }, (_, shade) => GROUP_COLORS.slice(shade * HUES + first, shade * HUES + first + COLUMNS)),
);

export function ColorPicker({ value, onChange }: { value: string; onChange: (color: string) => void }) {
  return (
    <View style={styles.blocks} accessibilityRole="radiogroup">
      {BLOCKS.map((rows, block) => (
        <View key={block} style={styles.block}>
          {rows.map((row) => (
            <View key={row[0]!.hex} style={styles.row}>
              {row.map((c) => (
                <Pressable
                  key={c.hex}
                  accessibilityRole="radio"
                  accessibilityLabel={`${c.label} color`}
                  accessibilityState={{ checked: c.hex === value }}
                  onPress={() => onChange(c.hex)}
                  style={styles.cell}
                >
                  {/* The ring is always there, clear until picked, so nothing moves. */}
                  <View style={[styles.ring, c.hex === value && styles.ringOn]}>
                    <View style={[styles.dot, { backgroundColor: c.hex }]} />
                  </View>
                </Pressable>
              ))}
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  blocks: { gap: spacing.lg },
  block: { gap: spacing.sm },
  row: { flexDirection: 'row' },
  cell: { flex: 1, alignItems: 'center' },
  ring: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: radius.full, borderWidth: 2, borderColor: 'transparent' },
  ringOn: { borderColor: palette.brand },
  dot: { width: 34, height: 34, borderRadius: radius.full },
});
