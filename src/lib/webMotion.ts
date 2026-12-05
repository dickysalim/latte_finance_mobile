import { Platform, type ViewStyle } from 'react-native';

/** On web, React Native's Animated runs on the JS thread and drops frames on phones: let the browser move things. */
export const web = Platform.OS === 'web';

/** How the web keyboard slides (lib/phoneKeyboard.web.ts). What moves with it uses the same, so nothing lags or snaps. */
export const KEYBOARD_MS = 250;
export const KEYBOARD_EASE = 'cubic-bezier(0.38, 0.7, 0.125, 1)';

/** A CSS transition of the transform. The default curve is the one Animated.timing uses. */
export const cssTransition = (ms: number, easing = 'ease-in-out') =>
  ({ transitionProperty: 'transform', transitionDuration: `${ms}ms`, transitionTimingFunction: easing }) as ViewStyle;
