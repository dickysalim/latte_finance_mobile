import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ACCOUNT_ICONS, type AccountIconKey } from '@/lib/accountIcons';
import { palette, radius, spacing } from '@/theme';
import { AccountIcon } from './account-icon';
import { ChevronIcon } from './icons';
import { PanelHeader } from './panel-header';
import { ThemedText } from './themed-text';

/** The account's icon, shown like a profile picture. Tapping it opens a full screen of choices. */
export function IconPicker({ value, onChange }: { value: AccountIconKey; onChange: (key: AccountIconKey) => void }) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <View style={styles.field}>
      <Pressable accessibilityRole="button" accessibilityLabel="Change icon" onPress={() => setOpen(true)} style={({ pressed }) => [styles.avatar, pressed && styles.pressed]}>
        <AccountIcon name={value} color={palette.onBrand} size={56} />
      </Pressable>
      <ThemedText variant="caption">Tap to change icon</ThemedText>

      {open ? (
        <Modal visible animationType="slide" onRequestClose={close}>
          <SafeAreaView style={styles.panel}>
            <View style={styles.header}>
              <PanelHeader
                title="Choose Icon"
                left={
                  <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={close} hitSlop={8} style={styles.back}>
                    <ChevronIcon color={palette.textHeading} direction="left" />
                  </Pressable>
                }
              />
            </View>
            <ScrollView contentContainerStyle={styles.grid} accessibilityRole="radiogroup">
              {ACCOUNT_ICONS.map(({ key, label }) => {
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
            </ScrollView>
          </SafeAreaView>
        </Modal>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { alignItems: 'center', gap: spacing.sm },
  avatar: { width: 104, height: 104, alignItems: 'center', justifyContent: 'center', borderRadius: radius.full, backgroundColor: palette.brand },
  pressed: { opacity: 0.8 },
  panel: { flex: 1, backgroundColor: palette.background },
  header: { padding: spacing.md },
  back: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: radius.full, borderWidth: 1, borderColor: palette.borderStrong, backgroundColor: palette.surface },
  grid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: spacing.md, paddingHorizontal: spacing.sm, paddingBottom: 46 },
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
