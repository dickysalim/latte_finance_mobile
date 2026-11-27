import { StyleSheet, View } from 'react-native';

import { palette, radius } from '@/theme';

/** How far along something is, from 0 to 1. `warn` and `over` colour it as a limit that is close or passed. */
export function ProgressBar({ ratio, warn = false, over = false }: { ratio: number; warn?: boolean; over?: boolean }) {
  const pct = Math.round(Math.min(1, Math.max(0, ratio)) * 100);
  return (
    <View style={styles.track}>
      <View style={[styles.fill, warn && styles.warn, over && styles.over, { width: `${pct}%` }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  track: { height: 6, borderRadius: radius.full, overflow: 'hidden', backgroundColor: palette.appBorder },
  fill: { height: '100%', borderRadius: radius.full, backgroundColor: palette.brand },
  warn: { backgroundColor: palette.warning },
  over: { backgroundColor: palette.error },
});
