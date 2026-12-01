import type { Tabs } from 'expo-router';
import type { ComponentProps } from 'react';
import { Dimensions, Easing } from 'react-native';

import { motion } from '@/theme';

/** A page pushed over another, and going back: starts and ends gently. */
const page = { animation: 'timing' as const, config: { duration: motion.slow - 80, easing: Easing.inOut(Easing.cubic) } };
export const pageSpec = { open: page, close: page };

/** Moving between tabs. */
export const tabSpec = { animation: 'timing' as const, config: { duration: motion.base, easing: Easing.out(Easing.cubic) } };

type Options = Exclude<ComponentProps<typeof Tabs>['screenOptions'], ((props: never) => unknown) | undefined>;

/** The tab picked slides in from its side of the bar as the other slides out. No fading. */
export const tabSlide: NonNullable<Options['sceneStyleInterpolator']> = ({ current }) => {
  const { width } = Dimensions.get('window');
  return { sceneStyle: { transform: [{ translateX: current.progress.interpolate({ inputRange: [-1, 0, 1], outputRange: [-width, 0, width] }) }] } };
};
