import type { ReactNode } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';

import { maxContentWidth, palette, spacing, stickyBottom } from '@/theme';
import { ThemedText } from './themed-text';

/** A panel that slides up from the bottom over a dimmed page. Tapping outside closes it. */
export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return (
    <Modal transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.wrap}>
        <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={onClose} style={styles.dim} />
        <View style={styles.panel} accessibilityViewIsModal>
          <ThemedText variant="headline">{title}</ThemedText>
          {children}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, justifyContent: 'flex-end', alignItems: 'center' },
  dim: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(0, 0, 0, 0.35)' },
  panel: {
    width: '100%',
    maxWidth: maxContentWidth,
    maxHeight: '80%',
    gap: spacing.md,
    padding: spacing.md,
    paddingBottom: stickyBottom,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    backgroundColor: palette.surface,
  },
});
