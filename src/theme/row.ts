import type { ViewStyle } from 'react-native';

import { palette } from './colors';
import { radius, shadows } from './layout';

/** The surface of every list row: white, rounded, floating on a soft shadow. */
export const floatingRow: ViewStyle = {
  borderRadius: radius.lg,
  borderCurve: 'continuous',
  backgroundColor: palette.surface,
  boxShadow: shadows.row,
};
