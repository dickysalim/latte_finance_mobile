import { StyleSheet, View } from 'react-native';
import Reanimated from 'react-native-reanimated';

import { transition } from '@/lib/motion';
import { palette, radius } from '@/theme';

/** A bar that grows to a new share from the one it showed. `mark` draws a line across it, such as a minimum. */
export function GrowingBar({ ratio, color = palette.brand, mark }: { ratio: number; color?: string; mark?: number }) {
  return (
    <View>
      <View style={styles.track}>
        <Reanimated.View style={[styles.fill, transition(['width', 'backgroundColor'], 700, 'travel', 150), { width: `${Math.min(1, Math.max(0, ratio)) * 100}%`, backgroundColor: color }]} />
      </View>
      {mark === undefined ? null : <View testID="progress-mark" style={[styles.mark, { left: `${Math.min(1, Math.max(0, mark)) * 100}%` }]} />}
    </View>
  );
}

const styles = StyleSheet.create({
  track: { height: 6, borderRadius: radius.full, overflow: 'hidden', backgroundColor: palette.surfacePressed },
  fill: { height: 6, borderRadius: radius.full },
  mark: { position: 'absolute', top: -3, width: 2, height: 12, marginLeft: -1, backgroundColor: palette.textHeading },
});
