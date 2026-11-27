import { useState, type ReactNode } from 'react';
import { Keyboard, Pressable, StyleSheet, View } from 'react-native';

import { matches } from '@/lib/matches';
import { floatingRow, palette, spacing } from '@/theme';
import { PickerModal } from './picker-modal';
import { SelectBox } from './select-box';
import { TextField } from './text-field';
import { ThemedText } from './themed-text';

export type Option = { id: string; label: string; icon?: ReactNode };

type Props = {
  label: string;
  /** What is being picked, when the label does not say it, such as "account" for "Paid from". */
  noun?: string;
  options: Option[];
  value: string | null;
  onChange: (id: string) => void;
  error?: string;
  hint?: string;
  disabled?: boolean;
  /** Shown in the box instead of the chosen option, for a saved choice that is not in the list. */
  text?: string;
};

/** One choice out of a list, picked from a full screen with a search. */
export function OptionSelect({ label, noun = label.toLowerCase(), options, value, onChange, error, hint, disabled, text }: Props) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const chosen = options.find((o) => o.id === value);
  const found = options.filter((o) => matches(o.label, query));
  const close = () => {
    // The search field must lose focus before it goes, or the page keeps its footer hidden.
    Keyboard.dismiss();
    setOpen(false);
  };
  return (
    <>
      <SelectBox
        label={label}
        text={text ?? chosen?.label ?? `Choose ${noun}`}
        error={error}
        hint={hint}
        disabled={disabled}
        onPress={() => {
          setQuery('');
          setOpen(true);
        }}
      />
      {open ? (
        <PickerModal
          title={`Choose ${noun[0].toUpperCase()}${noun.slice(1)}`}
          onClose={close}
          top={<TextField label="Search" value={query} onChangeText={setQuery} autoCapitalize="none" autoCorrect={false} />}
        >
          {found.length === 0 ? (
            <ThemedText variant="caption" style={styles.none}>
              Nothing found
            </ThemedText>
          ) : (
            <View style={styles.list}>
              {found.map((o, i) => (
                <Pressable
                  key={o.id}
                  accessibilityRole="button"
                  accessibilityLabel={o.label}
                  accessibilityState={{ selected: o.id === value }}
                  onPress={() => {
                    close();
                    onChange(o.id);
                  }}
                  style={[styles.choice, i > 0 && styles.line, o.id === value && styles.on]}
                >
                  {o.icon}
                  <ThemedText variant="bodyStrong">{o.label}</ThemedText>
                </Pressable>
              ))}
            </View>
          )}
        </PickerModal>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  list: { ...floatingRow, overflow: 'hidden', marginHorizontal: spacing.sm, marginTop: spacing.xs },
  choice: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: 56, paddingHorizontal: spacing.md },
  line: { borderTopWidth: 1, borderTopColor: palette.appBorder },
  on: { backgroundColor: palette.appBorder },
  none: { textAlign: 'center' },
});
