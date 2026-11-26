import type { ReactNode } from 'react';
import { Modal, Pressable, StyleSheet, View, type LayoutChangeEvent } from 'react-native';

import { maxContentWidth, palette, spacing, stickyBottom } from '@/theme';
import { ThemedText } from './themed-text';

type Props = {
  title?: string;
  /** False leaves the page behind as it is, for a panel that works together with it. */
  dim?: boolean;
  onLayout?: (e: LayoutChangeEvent) => void;
  onClose: () => void;
  children: ReactNode;
};

/** A panel that slides up from the bottom, by default over a dimmed page. Tapping outside closes it. */
export function Sheet({ title, dim = true, onLayout, onClose, children }: Props) {
  return (
    <Modal transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.wrap}>
        <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={onClose} style={[styles.outside, dim && styles.dim]} />
        <View style={[styles.panel, !dim && styles.lifted]} onLayout={onLayout} accessibilityViewIsModal>
          {title ? <ThemedText variant="headline">{title}</ThemedText> : null}
          {children}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, justifyContent: 'flex-end', alignItems: 'center' },
  outside: { ...StyleSheet.absoluteFill },
  dim: { backgroundColor: 'rgba(0, 0, 0, 0.35)' },
  // Without dimming, a shadow is what separates the panel from the page.
  lifted: { boxShadow: '0 -4px 16px rgba(0, 0, 0, 0.12)' },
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
