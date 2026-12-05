import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Animated, Easing, type ViewInstance } from 'react-native';

import { nativeDriver } from '@/lib/nativeDriver';
import { web } from '@/lib/webMotion';

const TIME = 200;
const RISE = 6;
const late = (index: number) => Math.min(index, 8) * 30;

/** Rows of a section just opened come up into place, one a little after the other. */
export function Reveal({ index, children }: { index: number; children: ReactNode }) {
  const [at] = useState(() => new Animated.Value(0));
  const row = useRef<ViewInstance>(null);
  const first = useRef(index);
  // Web: the browser moves the row, set up before it is first painted.
  useLayoutEffect(() => {
    if (!web) return;
    const run = (row.current as unknown as HTMLElement | null)?.animate?.(
      [{ opacity: 0, transform: `translateY(${RISE}px)` }, { opacity: 1, transform: 'translateY(0)' }],
      { duration: TIME, delay: late(first.current), easing: 'cubic-bezier(0.23, 1, 0.32, 1)', fill: 'backwards' },
    );
    return () => run?.cancel();
  }, []);
  useEffect(() => {
    if (web) return;
    const run = Animated.timing(at, { toValue: 1, duration: TIME, delay: late(index), easing: Easing.bezier(0.23, 1, 0.32, 1), useNativeDriver: nativeDriver });
    run.start();
    return () => run.stop();
  }, [at, index]);
  const style = web ? undefined : { opacity: at, transform: [{ translateY: at.interpolate({ inputRange: [0, 1], outputRange: [RISE, 0] }) }] };
  return (
    <Animated.View ref={row as never} style={style}>
      {children}
    </Animated.View>
  );
}
