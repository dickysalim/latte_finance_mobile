import { StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import type { Transaction } from '@/api';
import { KINDS } from '@/lib/transactionKinds';
import { fontFamily, palette, radius, spacing } from '@/theme';
import { ThemedText } from './themed-text';

// Money out goes up and away, money in comes down; a transfer goes both ways; an adjustment is a pair of sliders.
const ARROWS = {
  out: 'M7 17 17 7M9 7h8v8',
  in: 'M17 7 7 17M15 17H7V9',
  moved: 'M4 8h15m-4-4 4 4-4 4M20 16H5m4-4-4 4 4 4',
  adjusted: 'M4 8h9m5 0h2M4 16h2m5 0h9M15.5 5.5v5M8.5 13.5v5',
};

const TONES = {
  in: { ink: palette.success, surface: palette.successSurface },
  out: { ink: palette.error, surface: palette.errorSurface },
  adjusted: { ink: palette.warning, surface: palette.warningSurface },
  moved: { ink: palette.transfer, surface: palette.brandTint },
};

function toneOf(type: Transaction['type']): keyof typeof TONES {
  if (type.startsWith('transfer')) return 'moved';
  if (type.startsWith('adjust')) return 'adjusted';
  return type === 'income' || type === 'debt_in' ? 'in' : 'out';
}

/** What kind of transaction this is: its colour, a mark and its name. */
export function TypePill({ type }: { type: Transaction['type'] }) {
  const key = toneOf(type);
  const { ink, surface } = TONES[key];
  return (
    <View style={[styles.pill, { backgroundColor: surface, borderColor: ink }]}>
      <View style={[styles.mark, { backgroundColor: ink }]}>
        <Svg width={12} height={12} viewBox="0 0 24 24">
          <Path d={ARROWS[key]} stroke={palette.onPrimary} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </Svg>
      </View>
      <ThemedText style={[styles.text, { color: ink }]}>{KINDS[type]}</ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: { flexDirection: 'row', alignItems: 'center', flexShrink: 1, gap: spacing.sm, paddingVertical: 3, paddingLeft: 3, paddingRight: spacing.md, borderRadius: radius.full, borderWidth: 1 },
  mark: { width: 22, height: 22, alignItems: 'center', justifyContent: 'center', borderRadius: radius.full },
  text: { flexShrink: 1, fontFamily: fontFamily.bodySemiBold, fontSize: 13, lineHeight: 18 },
});
