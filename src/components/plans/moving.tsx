import { useState, type ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Animated, { Easing, FadeOut, Keyframe, LinearTransition } from 'react-native-reanimated';

import { CURVES } from '@/lib/motion';

type Props = {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  /** Its stamp has landed on it: it travels more slowly, over the others. */
  landed?: boolean;
  /** Finished for good: it shrinks away where it is. */
  vanishes?: boolean;
};

const curve = () => Easing.bezier(...(CURVES.travel as readonly [number, number, number, number]));

/** An item of a list that travels to its new place when the order changes, and fades away when it leaves. */
export function Moving({ children, style, landed, vanishes }: Props) {
  const [stamped, setStamped] = useState(!!landed);
  if (landed && !stamped) setStamped(true);
  const leaving = vanishes || stamped
    ? new Keyframe({ 0: { opacity: 1, transform: [{ scale: 1 }] }, 100: { opacity: 0, transform: [{ scale: 0.92 }], easing: Easing.in(Easing.quad) } }).duration(360)
    : FadeOut.duration(315);
  // The others close up once it has gone.
  return (
    <Animated.View layout={LinearTransition.duration(stamped ? 560 : 420).easing(curve())} exiting={leaving} style={[style, stamped && { zIndex: 1 }]}>
      {children}
    </Animated.View>
  );
}
