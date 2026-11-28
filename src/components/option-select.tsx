import { useState, type ReactNode } from 'react';
import { Keyboard, Pressable, StyleSheet, View } from 'react-native';

import { matches } from '@/lib/matches';
import { floatingRow, palette, spacing } from '@/theme';
import { ChoicePills } from './choice-pills';
import { PickerModal } from './picker-modal';
import { SelectBox } from './select-box';
import { TextField } from './text-field';
import { ThemedText } from './themed-text';

export type Option = { id: string; label: string; icon?: ReactNode; group?: string; /** Shown at the end of the row, such as a balance. */ detail?: string; /** Shown under the row, such as a card's limit. */ more?: ReactNode };

type Props = {
  label: string;
  /** What is being picked, when the label does not say it, such as "account" for "Pay from". */
  noun?: string;
  options: Option[];
  /** Pills above the list that show one group of options at a time. */
  groups?: readonly { value: string; label: string }[];
  value: string | null;
  onChange: (id: string) => void;
  error?: string;
  hint?: string;
  disabled?: boolean;
  /** Shown in the box instead of the chosen option, for a saved choice that is not in the list. */
  text?: string;
  /** Shown in the box beside the choice. */
  icon?: ReactNode;
};

/** One choice out of a list, picked from a full screen with a search. */
export function OptionSelect({ label, noun = label.toLowerCase(), options, groups, value, onChange, error, hint, disabled, text, icon }: Props) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [picked, setPicked] = useState('');
  const chosen = options.find((o) => o.id === value);
  // Until one is tapped: the group of the chosen option, or the first.
  const group = picked || (chosen?.group ?? groups?.[0]?.value);
  const found = options.filter((o) => (!groups || o.group === group) && matches(o.label, query));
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
        icon={icon}
        error={error}
        hint={hint}
        disabled={disabled}
        onPress={() => {
          setQuery('');
          setPicked('');
          setOpen(true);
        }}
      />
      {open ? (
        <PickerModal
          title={`Choose ${noun[0].toUpperCase()}${noun.slice(1)}`}
          onClose={close}
          top={
            <>
              {groups ? <ChoicePills options={groups} value={group ?? null} onChange={setPicked} /> : null}
              <TextField label="Search" value={query} onChangeText={setQuery} autoCapitalize="none" autoCorrect={false} />
            </>
          }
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
                  <View style={styles.row}>
                    {o.icon}
                    <ThemedText variant="bodyStrong" style={styles.name}>
                      {o.label}
                    </ThemedText>
                    {o.detail ? <ThemedText variant="caption">{o.detail}</ThemedText> : null}
                  </View>
                  {o.more}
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
  choice: { justifyContent: 'center', gap: spacing.sm, minHeight: 56, paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  line: { borderTopWidth: 1, borderTopColor: palette.appBorder },
  on: { backgroundColor: palette.appBorder },
  name: { flex: 1 },
  none: { textAlign: 'center' },
});
