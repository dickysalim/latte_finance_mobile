import { useLayoutEffect, useRef, useState } from 'react';
import { Animated, type ViewInstance, type ViewStyle } from 'react-native';

import { motion } from '@/theme';
import { lightFeel } from './haptics';
import { cssCurve, easing, reducedMotion } from './motion';
import { nativeDriver } from './nativeDriver';
import { playSound } from './sound';
import { cssTransition, web } from './webMotion';

/** How far the card sinks while it is being saved. */
const PRESSED = 0.96;
/** The stamp starts this big and comes down to its resting tilt. */
const FROM = 2.4;
const TILT = '-5deg';
const LANDS = 300;

/**
 * The feel of a card being decided: it sinks while saving, and its stamp comes down. A confirmed one is also heard
 * and felt. A card already stamped when drawn (the past chat) does not move.
 */
export function useStamp(status: string, saving: boolean) {
  const card = useRef<ViewInstance>(null);
  const stamp = useRef<ViewInstance>(null);
  const was = useRef(status);
  const [press] = useState(() => new Animated.Value(1));
  const [drop] = useState(() => new Animated.Value(1));

  useLayoutEffect(() => {
    if (web) return;
    Animated.spring(press, { toValue: saving ? PRESSED : 1, speed: 20, bounciness: 0, useNativeDriver: nativeDriver }).start();
  }, [saving, press]);

  useLayoutEffect(() => {
    const landed = status !== was.current && status !== 'pending';
    was.current = status;
    if (!landed) return;
    if (status === 'confirmed') {
      // Heard and felt as the stamp comes down.
      setTimeout(() => {
        playSound('approved');
        lightFeel();
      }, 90);
    }
    if (reducedMotion()) return;
    if (!web) {
      drop.setValue(0);
      Animated.timing(drop, { toValue: 1, duration: LANDS, easing: easing('quiet'), useNativeDriver: nativeDriver }).start();
      return;
    }
    (stamp.current as unknown as HTMLElement | null)?.animate?.(
      [
        { transform: `scale(${FROM}) rotate(${TILT})`, opacity: 0 },
        { transform: `scale(1) rotate(${TILT})`, opacity: 1 },
      ],
      { duration: LANDS, easing: cssCurve('quiet') },
    );
  }, [status, drop]);

  const cardStyle = web
    ? ([cssTransition(motion.fast, 'ease-out'), { transform: [{ scale: saving ? PRESSED : 1 }] }] as ViewStyle[])
    : { transform: [{ scale: press }] };
  const stampStyle = web
    ? undefined
    : { opacity: drop, transform: [{ scale: drop.interpolate({ inputRange: [0, 1], outputRange: [FROM, 1] }) }, { rotate: TILT }] };

  return { card, stamp, cardStyle, stampStyle };
}
