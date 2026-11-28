import { StyleSheet, View } from 'react-native';

import { palette, radius } from '@/theme';

/** How far along something is, from 0 to 1. `warn` and `over` colour it as a limit that is close or passed. */
export function ProgressBar({ ratio, warn = false, over = false, mark }: { ratio: number; warn?: boolean; over?: boolean; mark?: number }) {
  const pct = Math.round(Math.min(1, Math.max(0, ratio)) * 100);
  return (
    <View>
      <View style={styles.track}>
        <View style={[styles.fill, warn && styles.warn, over && styles.over, { width: `${pct}%` }]} />
      </View>
      {/* Outside the track, which clips, so the line stands above and below the bar without taking room. */}
      {mark === undefined ? null : <View testID="progress-mark" style={[styles.mark, { left: `${Math.round(Math.min(1, Math.max(0, mark)) * 100)}%` }]} />}
    </View>
  );
}

const styles = StyleSheet.create({
  track: { height: 6, borderRadius: radius.full, overflow: 'hidden', backgroundColor: palette.appBorder },
  fill: { height: '100%', borderRadius: radius.full, backgroundColor: palette.brand },
  mark: { position: 'absolute', top: -3, width: 2, height: 12, marginLeft: -1, backgroundColor: palette.warning },
  warn: { backgroundColor: palette.warning },
  over: { backgroundColor: palette.error },
});
