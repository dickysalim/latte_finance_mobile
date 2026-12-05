import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Animated, Easing, StyleSheet } from 'react-native';

import { nativeDriver } from '@/lib/nativeDriver';

const FAR = 60;

/** When `at` changes, what it holds comes in from the side it lies on: later from the right, earlier from the left. */
export function SlideIn({ at, children }: { at: string; children: ReactNode }) {
  const [offset] = useState(() => new Animated.Value(0));
  const was = useRef(at);
  useLayoutEffect(() => {
    if (was.current === at) return;
    offset.setValue(at > was.current ? FAR : -FAR);
    was.current = at;
    Animated.timing(offset, { toValue: 0, duration: 380, easing: Easing.out(Easing.cubic), useNativeDriver: nativeDriver }).start();
  }, [at, offset]);
  return <Animated.View style={[styles.stack, { transform: [{ translateX: offset }], opacity: offset.interpolate({ inputRange: [-FAR, 0, FAR], outputRange: [0, 1, 0] }) }]}>{children}</Animated.View>;
}

const styles = StyleSheet.create({ stack: { gap: 10 } });
