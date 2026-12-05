import { StyleSheet, View } from 'react-native';
import Reanimated from 'react-native-reanimated';

import { reducedMotion } from '@/lib/motion';

import { floatingRow, palette, radius } from '@/theme';
import { Button } from './button';
import { ThemedText } from './themed-text';

/** A card that says why there is nothing to show: empty, or not loaded with a way to try again. */
export function StateCard({ title, text, onRetry }: { title: string; text?: string; onRetry?: () => void }) {
  return (
    <View style={styles.card}>
      <ThemedText variant="rowTitle" style={styles.centered}>
        {title}
      </ThemedText>
      {text ? <ThemedText style={styles.text}>{text}</ThemedText> : null}
      {onRetry ? <Button title="Try again" variant="secondary" compact onPress={onRetry} style={styles.retry} /> : null}
    </View>
  );
}

/** Quiet blocks where rows will be, so nothing jumps when they come. */
export function SkeletonRows({ count = 3, height = 52 }: { count?: number; height?: number }) {
  return (
    <Reanimated.View style={[styles.rows, !reducedMotion() && pulse]} accessibilityLabel="Loading">
      {Array.from({ length: count }, (_, i) => (
        <View key={i} style={[styles.row, { height }, i > 0 && styles.divided]}>
          <View style={styles.dot} />
          <View style={styles.long} />
          <View style={styles.short} />
        </View>
      ))}
    </Reanimated.View>
  );
}

/** Waiting rows breathe. */
const pulse = {
  animationName: { from: { opacity: 1 }, to: { opacity: 0.45 } },
  animationDuration: '1200ms',
  animationTimingFunction: 'ease-in-out',
  animationIterationCount: 'infinite',
  animationDirection: 'alternate',
} as object;

const styles = StyleSheet.create({
  card: { ...floatingRow, borderRadius: radius.card, alignItems: 'center', gap: 6, paddingVertical: 32, paddingHorizontal: 20 },
  centered: { textAlign: 'center' },
  text: { fontSize: 11, lineHeight: 16, textAlign: 'center', color: palette.textHint },
  retry: { borderRadius: radius.full, minHeight: 32, paddingHorizontal: 14, marginTop: 6 },
  rows: { ...floatingRow, borderRadius: radius.card },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 12 },
  divided: { borderTopWidth: 1, borderTopColor: palette.surfacePressed },
  dot: { width: 32, height: 32, borderRadius: radius.full, backgroundColor: palette.surfacePressed },
  long: { flex: 1, maxWidth: 130, height: 9, borderRadius: radius.full, backgroundColor: palette.surfacePressed },
  short: { marginLeft: 'auto', width: 70, height: 9, borderRadius: radius.full, backgroundColor: palette.surfacePressed },
});
