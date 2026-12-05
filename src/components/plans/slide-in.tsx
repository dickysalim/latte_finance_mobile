import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Animated, Easing, StyleSheet, type ViewInstance } from 'react-native';

import { nativeDriver } from '@/lib/nativeDriver';
import { web } from '@/lib/webMotion';

const FAR = 60;
const TIME = 380;

/** When `at` changes, what it holds comes in from the side it lies on: later from the right, earlier from the left. */
export function SlideIn({ at, children }: { at: string; children: ReactNode }) {
  const [offset] = useState(() => new Animated.Value(0));
  const was = useRef(at);
  const stack = useRef<ViewInstance>(null);
  useLayoutEffect(() => {
    if (was.current === at) return;
    const from = at > was.current ? FAR : -FAR;
    was.current = at;
    if (web) {
      (stack.current as unknown as HTMLElement | null)?.animate?.(
        [{ opacity: 0, transform: `translateX(${from}px)` }, { opacity: 1, transform: 'translateX(0)' }],
        { duration: TIME, easing: 'cubic-bezier(0.33, 1, 0.68, 1)' },
      );
      return;
    }
    offset.setValue(from);
    Animated.timing(offset, { toValue: 0, duration: TIME, easing: Easing.out(Easing.cubic), useNativeDriver: nativeDriver }).start();
  }, [at, offset]);
  const moving = web ? undefined : { transform: [{ translateX: offset }], opacity: offset.interpolate({ inputRange: [-FAR, 0, FAR], outputRange: [0, 1, 0] }) };
  return (
    <Animated.View ref={stack as never} style={[styles.stack, moving]}>
      {children}
    </Animated.View>
  );
}

const styles = StyleSheet.create({ stack: { gap: 10 } });
