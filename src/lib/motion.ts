import { AccessibilityInfo, Easing, Platform, type ViewStyle } from 'react-native';

/** The curves of the design: the quiet default, Solms, the month cycle, and travel. */
export const CURVES = {
  quiet: [0.23, 1, 0.32, 1],
  soft: [0.33, 1, 0.68, 1],
  cycle: [0.32, 0.72, 0, 1],
  travel: [0.45, 0, 0.2, 1],
} as const;
export type Curve = keyof typeof CURVES;

export const cssCurve = (curve: Curve) => `cubic-bezier(${CURVES[curve].join(', ')})`;
export const easing = (curve: Curve) => Easing.bezier(...(CURVES[curve] as readonly [number, number, number, number]));

const onWeb = Platform.OS === 'web';

let still = false;
if (!onWeb) {
  AccessibilityInfo?.isReduceMotionEnabled?.()?.then?.((on) => {
    still = !!on;
  });
  AccessibilityInfo?.addEventListener?.('reduceMotionChanged', (on) => {
    still = on;
  });
}

/** The person has asked for less motion: everything is then instant. */
export const reducedMotion = () => (onWeb ? !!globalThis.window?.matchMedia?.('(prefers-reduced-motion: reduce)').matches : still);

/** `ms`, or nothing at all for someone who asked for less motion. */
export const timed = (ms: number) => (reducedMotion() ? 0 : ms);

const dashed = (name: string) => name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);

/** A change of these style properties is travelled, not jumped. For a view from react-native-reanimated (or any view on web). */
export function transition(properties: string[], ms: number, curve: Curve = 'quiet', delay = 0): ViewStyle {
  return {
    transitionProperty: onWeb ? properties.map(dashed).join(', ') : properties,
    transitionDuration: `${timed(ms)}ms`,
    transitionDelay: `${timed(delay)}ms`,
    transitionTimingFunction: cssCurve(curve),
  } as unknown as ViewStyle;
}
