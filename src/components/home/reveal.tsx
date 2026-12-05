import { useEffect, useState, type ReactNode } from 'react';
import { Animated, Easing } from 'react-native';

import { nativeDriver } from '@/lib/nativeDriver';

/** Rows of a section just opened come up into place, one a little after the other. */
export function Reveal({ index, children }: { index: number; children: ReactNode }) {
  const [at] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const run = Animated.timing(at, { toValue: 1, duration: 200, delay: Math.min(index, 8) * 30, easing: Easing.bezier(0.23, 1, 0.32, 1), useNativeDriver: nativeDriver });
    run.start();
    return () => run.stop();
  }, [at, index]);
  return <Animated.View style={{ opacity: at, transform: [{ translateY: at.interpolate({ inputRange: [0, 1], outputRange: [6, 0] }) }] }}>{children}</Animated.View>;
}
