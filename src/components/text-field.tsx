import { useContext, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { FieldFocusContext } from '@/lib/fieldFocus';
import { fieldBox, palette, spacing, type } from '@/theme';
import { ThemedText } from './themed-text';

type Props = Omit<TextInputProps, 'style'> & {
  label: string;
  error?: string;
  hint?: string;
  /** Shows how much of maxLength is used, on the hint line. */
  counter?: boolean;
};

export function TextField({ label, error, hint, counter, secureTextEntry, onFocus, onBlur, ...input }: Props) {
  const [focused, setFocused] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const isPassword = !!secureTextEntry;
  const reportFocus = useContext(FieldFocusContext);

  return (
    <View style={styles.field}>
      <ThemedText variant="label">{label}</ThemedText>
      <View
        style={[
          styles.box,
          input.multiline && styles.boxMultiline,
          input.editable === false && styles.boxFixed,
          focused && styles.boxFocused,
          !!error && styles.boxError,
        ]}
      >
        <TextInput
          accessibilityLabel={label}
          placeholderTextColor={palette.textPlaceholder}
          selectionColor={palette.primary}
          secureTextEntry={isPassword && !revealed}
          onFocus={(e) => {
            setFocused(true);
            reportFocus(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            reportFocus(false);
            onBlur?.(e);
          }}
          style={[styles.input, input.multiline && styles.inputMultiline, input.editable === false && styles.inputFixed]}
          {...input}
        />
        {isPassword ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={revealed ? 'Hide password' : 'Show password'}
            hitSlop={8}
            onPress={() => setRevealed((r) => !r)}
          >
            <ThemedText variant="caption" style={styles.toggle}>
              {revealed ? 'Hide' : 'Show'}
            </ThemedText>
          </Pressable>
        ) : null}
      </View>
      {error ? (
        <ThemedText variant="error" accessibilityRole="alert">
          {error}
        </ThemedText>
      ) : hint ? (
        <ThemedText variant="caption">{hint}</ThemedText>
      ) : null}
      {counter ? (
        <ThemedText variant="caption" style={styles.counter}>
          {`${input.value?.length ?? 0}/${input.maxLength}`}
        </ThemedText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: spacing.xs },
  box: {
    ...fieldBox,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  boxFocused: { borderColor: palette.primary },
  boxFixed: { backgroundColor: palette.surfacePressed, borderColor: palette.border },
  inputFixed: { color: palette.textHint },
  boxError: { borderColor: palette.errorBorder },
  input: {
    flex: 1,
    paddingVertical: spacing.sm,
    fontFamily: type.input.fontFamily,
    fontSize: type.input.fontSize,
    color: type.input.color,
    // Web: the field box draws the focus ring, not the input.
    outlineWidth: 0,
  },
  // A fixed height: long text wraps and scrolls inside, and nothing below moves.
  boxMultiline: { height: 112, alignItems: 'stretch' },
  inputMultiline: { textAlignVertical: 'top' },
  counter: { alignSelf: 'flex-end' },
  toggle: { color: palette.textMuted, fontFamily: type.label.fontFamily },
});
