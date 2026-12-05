import { useEffect, useState, type ReactNode } from 'react';
import { Animated, View } from 'react-native';

import { easing, timed } from '@/lib/motion';
import { nativeDriver } from '@/lib/nativeDriver';
import { cssTransition, web } from '@/lib/webMotion';
import { motion, palette } from '@/theme';
import { ChevronIcon } from './icons';

/** The part of an accordion that opens and closes. Its content is only there while some of it can be seen. */
export function Collapse({ open, children }: { open: boolean; children: () => ReactNode }) {
  const [height] = useState(() => new Animated.Value(0));
  const [mounted, setMounted] = useState(open);
  // Fully open: the height is left to the content, so what grows inside is not cut off.
  const [settled, setSettled] = useState(open);
  const [full, setFull] = useState(0);
  if (open && !mounted) setMounted(true);
  // Closed before anything was measured: there is nothing to animate.
  if (!open && mounted && !full) setMounted(false);
  if (!open && settled) setSettled(false);

  useEffect(() => {
    if (!full) return;
    if (open && settled) {
      height.setValue(full);
      return;
    }
    const run = Animated.timing(height, { toValue: open ? full : 0, duration: timed(open ? 200 : 180), easing: easing('quiet'), useNativeDriver: false });
    run.start(({ finished }) => {
      if (!finished) return;
      if (open) setSettled(true);
      else {
        setFull(0);
        setMounted(false);
      }
    });
    return () => run.stop();
  }, [open, settled, full, height]);

  if (!mounted) return null;
  return (
    // Closing, it also fades away.
    <Animated.View style={{ overflow: 'hidden', height: open && settled ? undefined : height, opacity: open || !full ? 1 : height.interpolate({ inputRange: [0, full], outputRange: [0, 1], extrapolate: 'clamp' }) }}>
      <View onLayout={(e) => setFull(e.nativeEvent.layout.height)}>{children()}</View>
    </Animated.View>
  );
}

/** The arrow of an accordion: points right, and turns down as it opens. */
export function TurningChevron({ open, size }: { open: boolean; size: number }) {
  const [turn] = useState(() => new Animated.Value(open ? 1 : 0));
  useEffect(() => {
    if (!web) Animated.timing(turn, { toValue: open ? 1 : 0, duration: motion.quick, useNativeDriver: nativeDriver }).start();
  }, [open, turn]);
  const style = web
    ? [cssTransition(motion.quick), { transform: [{ rotate: open ? '90deg' : '0deg' }] }]
    : { transform: [{ rotate: turn.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '90deg'] }) }] };
  return (
    <Animated.View style={style}>
      <ChevronIcon direction="right" size={size} color={palette.textHint} />
    </Animated.View>
  );
}
