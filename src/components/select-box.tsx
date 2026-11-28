import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { controlHeight, palette, radius, spacing } from '@/theme';
import { ChevronIcon } from './icons';
import { ThemedText } from './themed-text';

type Props = { label: string; text: string; /** Shown before the text, such as a category's icon. */ icon?: ReactNode; error?: string; hint?: string; disabled?: boolean; onPress: () => void };

/** Looks like a text field, but opens a picker instead of the keyboard. */
export function SelectBox({ label, text, icon, error, hint, disabled, onPress }: Props) {
  return (
    <View style={styles.field}>
      <ThemedText variant="label">{label}</ThemedText>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityValue={{ text }}
        accessibilityState={{ disabled: !!disabled }}
        disabled={disabled}
        onPress={onPress}
        style={[styles.box, !!error && styles.boxError, disabled && styles.boxOff]}
      >
        {icon}
        <ThemedText style={styles.text}>{text}</ThemedText>
        {disabled ? null : <ChevronIcon color={palette.textHint} direction="right" />}
      </Pressable>
      {error ? (
        <ThemedText variant="error" accessibilityRole="alert">
          {error}
        </ThemedText>
      ) : hint ? (
        <ThemedText variant="caption">{hint}</ThemedText>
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
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: palette.borderStrong,
    backgroundColor: palette.surface,
  },
  boxError: { borderColor: palette.errorBorder },
  boxOff: { backgroundColor: palette.surfacePressed },
  text: { flex: 1, fontSize: 16 },
});
