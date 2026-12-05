import { useState } from 'react';
import { Keyboard, Pressable, StyleSheet, View } from 'react-native';

import { ACCOUNT_ICONS, type AccountIconKey } from '@/lib/accountIcons';
import { matches } from '@/lib/matches';
import { floatingRow, palette, radius, spacing } from '@/theme';
import { AccountIcon } from '../account-icon';
import { PickerModal } from '../picker-modal';
import { SearchBar } from '../search-bar';
import { ThemedText } from '../themed-text';

type Props = { open: boolean; value: AccountIconKey; onPick: (key: AccountIconKey) => void; onClose: () => void };

/** The account icons on a full panel, with a search. */
export function IconPanel({ open, value, onPick, onClose }: Props) {
  const [query, setQuery] = useState('');
  const close = () => {
    // The search field must lose focus before it goes, or the page keeps its footer hidden.
    Keyboard.dismiss();
    setQuery('');
    onClose();
  };
  const found = ACCOUNT_ICONS.filter((i) => matches(`${i.label} ${i.words}`, query));
  return (
    <PickerModal open={open} title="Choose Icon" onClose={close} top={<SearchBar label="Search icons" placeholder="Search icons: bank, car, gift" value={query} onChangeText={setQuery} autoCapitalize="none" autoCorrect={false} />}>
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
                  close();
                  onPick(key);
                }}
                style={styles.cell}
              >
                <View style={[styles.choice, selected && styles.on]}>
                  <AccountIcon name={key} color={selected ? palette.onBrand : palette.brand} size={24} />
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
  );
}

const styles = StyleSheet.create({
  grid: { ...floatingRow, flexDirection: 'row', flexWrap: 'wrap', rowGap: spacing.md, paddingVertical: spacing.md, marginHorizontal: spacing.sm, marginTop: spacing.xs },
  cell: { width: '25%', alignItems: 'center', gap: spacing.xs },
  choice: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center', borderRadius: radius.full, backgroundColor: palette.border },
  on: { backgroundColor: palette.brand },
  label: { textAlign: 'center' },
});
