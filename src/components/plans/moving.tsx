import type { ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Animated, { FadeOut, LinearTransition } from 'react-native-reanimated';

/** An item of a list that travels to its new place when the order changes, and fades away when it leaves. */
export function Moving({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <Animated.View layout={LinearTransition.duration(420)} exiting={FadeOut.duration(360)} style={style}>
      {children}
    </Animated.View>
  );
}
