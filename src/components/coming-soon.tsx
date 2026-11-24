import { StyleSheet, View } from 'react-native';

import { palette, radius, spacing } from '@/theme';
import { AppScreen } from './app-screen';
import { ThemedText } from './themed-text';

/** A tab whose flow is not built yet. It says so instead of pretending. */
export function ComingSoon({ title, note }: { title: string; note: string }) {
  return (
    <AppScreen>
      <ThemedText variant="title" accessibilityRole="header">
        {title}
      </ThemedText>
      <View style={styles.panel}>
        <ThemedText variant="bodyStrong">Not built yet</ThemedText>
        <ThemedText variant="caption" style={styles.centered}>
          {note}
        </ThemedText>
      </View>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  panel: {
    alignItems: 'center',
    gap: spacing.xs,
    padding: spacing.xl,
    borderRadius: radius.lg + 4,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: palette.appBorder,
    backgroundColor: palette.surface,
  },
  centered: { textAlign: 'center' },
});
