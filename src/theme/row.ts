import type { ViewStyle } from 'react-native';

import { palette } from './colors';
import { controlHeight, radius, shadows, spacing } from './layout';

/** The surface of every list row: white, rounded, floating on a soft shadow. */
export const floatingRow: ViewStyle = {
  borderRadius: radius.lg,
  borderCurve: 'continuous',
  backgroundColor: palette.surface,
  boxShadow: shadows.row,
};

/** The outlined circle of the buttons beside a page title. */
export const roundButton: ViewStyle = {
  width: 40,
  height: 40,
  alignItems: 'center',
  justifyContent: 'center',
  borderRadius: radius.full,
  borderWidth: 1,
  borderColor: palette.borderStrong,
  backgroundColor: palette.surface,
};

/** The box of every field, typed into or picked from. */
export const fieldBox: ViewStyle = {
  minHeight: controlHeight,
  paddingHorizontal: spacing.md,
  borderRadius: radius.lg,
  borderCurve: 'continuous',
  borderWidth: 1,
  borderColor: palette.borderStrong,
  backgroundColor: palette.surface,
};
