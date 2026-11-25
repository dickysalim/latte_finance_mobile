import { StyleSheet, View } from 'react-native';

import { palette, radius, spacing } from '@/theme';
import { ThemedText } from './themed-text';

type Props = {
  title: string;
  /** Headline of the empty state. */
  emptyTitle: string;
  /** One line under the empty headline. */
  emptyHint: string;
};

/** A Home panel with a title and an empty state. Placeholder until its feature is built. */
export function HomeSection({ title, emptyTitle, emptyHint }: Props) {
  return (
    <View style={styles.panel}>
      <ThemedText variant="headline">{title}</ThemedText>
      <View style={styles.empty}>
        <ThemedText variant="bodyStrong">{emptyTitle}</ThemedText>
        <ThemedText variant="caption" style={styles.centered}>
          {emptyHint}
        </ThemedText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radius.lg + 4,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: palette.appBorder,
    backgroundColor: palette.surface,
  },
  empty: { alignItems: 'center', gap: spacing.xs, paddingVertical: spacing.lg },
  centered: { textAlign: 'center' },
});
