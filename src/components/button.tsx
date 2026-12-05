import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { controlHeight, palette, radius, spacing, type } from '@/theme';
import { ThemedText } from './themed-text';

const variants = {
  primary: { background: palette.primary, pressed: palette.primaryPressed, text: palette.onPrimary, border: palette.primary },
  secondary: { background: palette.surface, pressed: palette.surfacePressed, text: palette.textHeading, border: palette.borderStrong },
  danger: { background: palette.error, pressed: palette.errorBorder, text: palette.onPrimary, border: palette.error },
  outline: { background: 'transparent', pressed: palette.surfacePressed, text: palette.primary, border: palette.primary },
  ghost: { background: 'transparent', pressed: palette.surfacePressed, text: palette.textMuted, border: 'transparent' },
} as const;

type Props = {
  title: string;
  /** What a screen reader says, when the title alone is not enough. */
  accessibilityLabel?: string;
  onPress?: () => void;
  variant?: keyof typeof variants;
  loading?: boolean;
  disabled?: boolean;
  /** A shorter button that is only as wide as its text, centred. */
  small?: boolean;
  /** Smaller still, with squarer corners: for a button beside a heading. */
  compact?: boolean;
  /** Small leading element, for example a provider mark. */
  icon?: ReactNode;
  style?: StyleProp<ViewStyle>;
};

export function Button({ title, accessibilityLabel, onPress, variant = 'primary', loading, disabled, small, compact, icon, style }: Props) {
  const v = variants[variant];
  const inactive = !!(disabled || loading);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityState={{ disabled: inactive, busy: !!loading }}
      disabled={inactive}
      onPress={onPress}
      hitSlop={compact ? 10 : undefined}
      style={({ pressed }) => [
        styles.base,
        {
          backgroundColor: pressed ? v.pressed : v.background,
          borderColor: v.border,
          opacity: disabled ? 0.45 : 1,
          transform: [{ scale: pressed ? 0.985 : 1 }],
        },
        small && styles.small,
        compact && styles.compact,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={v.text} />
      ) : (
        <View style={styles.row}>
          {icon}
          <ThemedText style={[type.button, compact && styles.compactText, { color: v.text }]}>{title}</ThemedText>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: controlHeight,
    borderRadius: radius.lg,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
    // Web: pointer cursor and no text selection on press.
    cursor: 'pointer',
  },
  small: { minHeight: 40, alignSelf: 'center' },
  compact: { minHeight: 28, alignSelf: 'center', paddingHorizontal: spacing.sm },
  compactText: { fontSize: 12, lineHeight: 16 },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
});
