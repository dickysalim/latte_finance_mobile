import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { controlHeight, palette, radius, spacing } from '@/theme';
import { ChevronIcon } from './icons';
import { ThemedText } from './themed-text';

type Option<T extends string> = { value: T; label: string };

type Props<T extends string> = {
  label: string;
  value: T;
  options: Option<T>[];
  onChange: (value: T) => void;
};

/** A drop down: the field shows the choice, tapping it opens the list right below. Works the same on web and native. */
export function SelectField<T extends string>({ label, value, options, onChange }: Props<T>) {
  const [open, setOpen] = useState(false);
  const current = options.find((o) => o.value === value);

  return (
    <View style={styles.field}>
      <ThemedText variant="label">{label}</ThemedText>
      <Pressable
        accessibilityRole="combobox"
        accessibilityLabel={label}
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen((o) => !o)}
        style={[styles.box, open && styles.boxOpen]}
      >
        <ThemedText style={styles.value}>{current?.label}</ThemedText>
        <ChevronIcon color={palette.textMuted} direction="down" />
      </Pressable>
      {open ? (
        <View style={styles.list} accessibilityRole="menu">
          {options.map((o) => {
            const selected = o.value === value;
            return (
              <Pressable
                key={o.value}
                accessibilityRole="menuitem"
                accessibilityLabel={o.label}
                accessibilityState={{ selected }}
                onPress={() => {
                  onChange(o.value);
                  setOpen(false);
                }}
                style={({ pressed }) => [styles.option, (selected || pressed) && styles.optionOn]}
              >
                <ThemedText variant={selected ? 'bodyStrong' : 'body'}>{o.label}</ThemedText>
              </Pressable>
            );
          })}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: spacing.xs },
  box: {
    minHeight: controlHeight,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: palette.borderStrong,
    backgroundColor: palette.surface,
  },
  boxOpen: { borderColor: palette.primary },
  value: { flex: 1 },
  list: {
    overflow: 'hidden',
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: palette.borderStrong,
    backgroundColor: palette.surface,
  },
  option: { minHeight: controlHeight - 4, justifyContent: 'center', paddingHorizontal: spacing.md },
  optionOn: { backgroundColor: palette.surfacePressed },
});
