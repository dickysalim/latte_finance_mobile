import type { TextStyle } from 'react-native';

import { palette } from './colors';

/** Font family names registered in src/theme/fonts.ts. One file per weight, so no fontWeight. */
export const fontFamily = {
  body: 'PlusJakartaSans_400Regular',
  bodyMedium: 'PlusJakartaSans_500Medium',
  bodySemiBold: 'PlusJakartaSans_600SemiBold',
  bodyBold: 'PlusJakartaSans_700Bold',
  bodyExtraBold: 'PlusJakartaSans_800ExtraBold',
  headingMedium: 'Outfit_500Medium',
  headingSemiBold: 'Outfit_600SemiBold',
  headingBold: 'Outfit_700Bold',
} as const;

/** One style for each job. Screens pick the job and do not set sizes of their own. */
export const type = {
  /** Big money on its own. */
  display: {
    fontFamily: fontFamily.headingBold,
    fontSize: 32,
    lineHeight: 38,
    letterSpacing: -0.4,
    color: palette.textHeading,
  },
  /** Screen titles. */
  title: {
    fontFamily: fontFamily.headingSemiBold,
    fontSize: 22,
    lineHeight: 28,
    letterSpacing: -0.2,
    color: palette.textHeading,
  },
  /** Section and sheet headings. */
  headline: {
    fontFamily: fontFamily.headingSemiBold,
    fontSize: 16,
    lineHeight: 22,
    color: palette.textHeading,
  },
  /** Reading text and values. */
  body: {
    fontFamily: fontFamily.body,
    fontSize: 14,
    lineHeight: 20,
    color: palette.textBody,
  },
  /** Emphasis in reading text. */
  bodyStrong: {
    fontFamily: fontFamily.bodySemiBold,
    fontSize: 14,
    lineHeight: 20,
    color: palette.textHeading,
  },
  /** The name over a field. */
  label: {
    fontFamily: fontFamily.bodySemiBold,
    fontSize: 13,
    lineHeight: 18,
    color: palette.textBody,
  },
  /** Buttons. */
  button: {
    fontFamily: fontFamily.bodySemiBold,
    fontSize: 14,
    lineHeight: 20,
  },
  /** What is typed or picked in a field. 16 keeps mobile browsers from zooming in on focus. */
  input: {
    fontFamily: fontFamily.body,
    fontSize: 16,
    lineHeight: 22,
    color: palette.textHeading,
  },
  /** A list row: its name and its amount. */
  rowTitle: {
    fontFamily: fontFamily.bodySemiBold,
    fontSize: 13,
    lineHeight: 18,
    color: palette.textHeading,
  },
  /** A list row: the lines under the name. */
  rowDetail: {
    fontFamily: fontFamily.body,
    fontSize: 11,
    lineHeight: 16,
    color: palette.textHint,
  },
  /** Hints and notes. */
  caption: {
    fontFamily: fontFamily.body,
    fontSize: 12,
    lineHeight: 16,
    color: palette.textHint,
  },
  /** What went wrong. */
  error: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 12,
    lineHeight: 16,
    color: palette.error,
  },
} as const satisfies Record<string, TextStyle>;

export type TypeVariant = keyof typeof type;
