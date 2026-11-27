import type { ReactNode } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { palette, radius, spacing } from '@/theme';
import { ChevronIcon } from './icons';
import { PanelHeader } from './panel-header';

type Props = {
  title: string;
  onClose: () => void;
  /** Stays in place above the choices, such as the search field. */
  top?: ReactNode;
  children: ReactNode;
};

/** A full screen of choices with Back, a part that stays on top and a part that scrolls. */
export function PickerModal({ title, onClose, top, children }: Props) {
  return (
    <Modal visible animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={styles.panel}>
        <View style={styles.header}>
          <PanelHeader
            title={title}
            left={
              <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={onClose} hitSlop={8} style={styles.back}>
                <ChevronIcon color={palette.textHeading} direction="left" />
              </Pressable>
            }
          />
          {top}
        </View>
        <ScrollView contentContainerStyle={styles.choices} keyboardShouldPersistTaps="handled">
          {children}
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  panel: { flex: 1, backgroundColor: palette.background },
  header: { gap: spacing.md, padding: spacing.md },
  back: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: radius.full, borderWidth: 1, borderColor: palette.borderStrong, backgroundColor: palette.surface },
  choices: { paddingHorizontal: spacing.sm, paddingBottom: 46 },
});
