import { StyleSheet, View } from 'react-native';

import { palette, radius, spacing } from '@/theme';
import { ThemedText } from './themed-text';

/** A credit limit warning: amber when close to the limit, solid red when past it. */
export function LimitWarning({ level, message }: { level: 'near' | 'over'; message: string }) {
  const over = level === 'over';
  return (
    <View accessibilityRole="alert" style={[styles.box, over ? styles.over : styles.near]}>
      <ThemedText variant="label" style={over ? styles.overText : styles.nearText}>
        {`⚠ ${message}`}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { padding: spacing.md, borderRadius: radius.lg },
  near: { backgroundColor: palette.warningSurface },
  nearText: { color: palette.warning },
  over: { backgroundColor: palette.error },
  overText: { color: palette.surface },
});
