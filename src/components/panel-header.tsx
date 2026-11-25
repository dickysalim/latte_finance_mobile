import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { spacing } from '@/theme';
import { ThemedText } from './themed-text';

type Props = {
  title: string;
  /** Button place on the left, for example Back. */
  left?: ReactNode;
  /** Button place on the right, for example Add. */
  right?: ReactNode;
};

/** The title row of every panel: the title is centred, the sides are free for buttons. */
export function PanelHeader({ title, left, right }: Props) {
  return (
    <View style={styles.row}>
      <View style={[styles.side, styles.left]}>{left}</View>
      <ThemedText variant="title" accessibilityRole="header" style={styles.title} numberOfLines={1}>
        {title}
      </ThemedText>
      <View style={[styles.side, styles.right]}>{right}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: 40 },
  // Equal sides keep the title in the middle whatever the buttons are.
  side: { flex: 1 },
  left: { alignItems: 'flex-start' },
  right: { alignItems: 'flex-end' },
  title: { textAlign: 'center' },
});
