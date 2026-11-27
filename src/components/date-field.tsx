import { useState } from 'react';
import { Keyboard, Pressable, StyleSheet, View } from 'react-native';

import { longDate } from '@/lib/calendar';
import { spacing } from '@/theme';
import { DatePicker } from './date-picker';
import { SelectBox } from './select-box';
import { ThemedText } from './themed-text';

type Props = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  hint?: string;
  future?: boolean;
  /** For a date that may be left out: offers to remove the one picked. */
  onClear?: () => void;
};

/** A date (YYYY-MM-DD) picked from the calendar. */
export function DateField({ label, value, onChange, error, hint, future, onClear }: Props) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <View style={styles.field}>
        <SelectBox
          label={label}
          text={longDate(value) || 'Choose a date'}
          error={error}
          hint={onClear && value ? undefined : hint}
          onPress={() => {
            Keyboard.dismiss();
            setOpen(true);
          }}
        />
        {/* Takes the line of the hint, so nothing below moves. */}
        {onClear && value && !error ? (
          <Pressable accessibilityRole="button" accessibilityLabel={`Remove ${label.toLowerCase()}`} onPress={onClear} hitSlop={8}>
            <ThemedText variant="caption" style={styles.clear}>
              Remove date
            </ThemedText>
          </Pressable>
        ) : null}
      </View>
      {open ? (
        <DatePicker
          title={label}
          value={value}
          startYear={new Date().getFullYear()}
          future={future}
          onPick={(next) => {
            onChange(next);
            setOpen(false);
          }}
          onClose={() => setOpen(false)}
        />
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  field: { gap: spacing.xs },
  clear: { textDecorationLine: 'underline' },
});
