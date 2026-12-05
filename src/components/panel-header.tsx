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
  /** Keeps the title in the middle at full size, for a header whose buttons are small. */
  balanced?: boolean;
};

/** The title row of every panel: the title is centred, the sides are free for buttons. */
export function PanelHeader({ title, left, right, balanced }: Props) {
  // With a button on both sides a long title has no room in the exact middle: it takes what is left, a size down.
  const crowded = !balanced && !!left && !!right;
  return (
    <View style={styles.row}>
      <View style={[!crowded && styles.side, styles.left]}>{left}</View>
      <ThemedText variant="title" accessibilityRole="header" style={[styles.title, crowded && styles.crowded]} numberOfLines={1}>
        {title}
      </ThemedText>
      <View style={[!crowded && styles.side, styles.right]}>{right}</View>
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
  crowded: { flex: 1, fontSize: 18 },
});
