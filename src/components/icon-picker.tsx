import { useState } from 'react';
import { Keyboard, Pressable, StyleSheet, View } from 'react-native';

import { ACCOUNT_ICONS, type AccountIconKey } from '@/lib/accountIcons';
import { matches } from '@/lib/matches';
import { palette, radius, spacing } from '@/theme';
import { AccountIcon } from './account-icon';
import { AvatarButton } from './avatar-button';
import { PickerModal } from './picker-modal';
import { TextField } from './text-field';
import { ThemedText } from './themed-text';

/** The account's icon, shown like a profile picture. Tapping it opens a full screen of choices, with a search. */
export function IconPicker({ value, onChange }: { value: AccountIconKey; onChange: (key: AccountIconKey) => void }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const close = () => {
    // The search field must lose focus before it goes, or the page keeps its footer hidden.
    Keyboard.dismiss();
    setOpen(false);
  };
  const found = ACCOUNT_ICONS.filter((i) => matches(`${i.label} ${i.words}`, query));

  return (
    <>
      <AvatarButton
        label="Change icon"
        caption="Tap to change icon"
        color={palette.brand}
        onPress={() => {
          setQuery('');
          setOpen(true);
        }}
      >
        <AccountIcon name={value} color={palette.onBrand} size={56} />
      </AvatarButton>

      {open ? (
        <PickerModal
          title="Choose Icon"
          onClose={close}
          top={<TextField label="Search icons" value={query} onChangeText={setQuery} placeholder="bank, car, gift" autoCapitalize="none" autoCorrect={false} />}
        >
          {found.length === 0 ? (
            <ThemedText variant="caption" style={styles.label}>
              No icons found
            </ThemedText>
          ) : (
            <View style={styles.grid} accessibilityRole="radiogroup">
              {found.map(({ key, label }) => {
                const selected = key === value;
                return (
                  <Pressable
                    key={key}
                    accessibilityRole="radio"
                    accessibilityLabel={`${label} icon`}
                    accessibilityState={{ checked: selected }}
                    onPress={() => {
                      onChange(key);
                      close();
                    }}
                    style={styles.cell}
                  >
                    <View style={[styles.choice, selected && styles.choiceOn]}>
                      <AccountIcon name={key} color={selected ? palette.onBrand : palette.textHeading} size={30} />
                    </View>
                    <ThemedText variant="caption" style={styles.label}>
                      {label}
                    </ThemedText>
                  </Pressable>
                );
              })}
            </View>
          )}
        </PickerModal>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: spacing.md },
  cell: { width: '25%', alignItems: 'center', gap: spacing.xs },
  choice: {
    width: 64,
    height: 64,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: palette.borderStrong,
    backgroundColor: palette.surface,
  },
  choiceOn: { borderColor: palette.brand, backgroundColor: palette.brand },
  label: { textAlign: 'center' },
});
