import { Platform, type ViewStyle } from 'react-native';

/** On web, React Native's Animated runs on the JS thread and drops frames on phones: let the browser move things. */
export const web = Platform.OS === 'web';

/** A CSS transition of the transform. The default curve is the one Animated.timing uses. */
export const cssTransition = (ms: number, easing = 'ease-in-out') =>
  ({ transitionProperty: 'transform', transitionDuration: `${ms}ms`, transitionTimingFunction: easing }) as ViewStyle;
