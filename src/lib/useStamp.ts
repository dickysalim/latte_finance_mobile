import { useLayoutEffect, useRef, useState } from 'react';
import { Animated, Vibration, type ViewInstance, type ViewStyle } from 'react-native';

import { motion } from '@/theme';
import { nativeDriver } from './nativeDriver';
import { playSound } from './sound';
import { cssTransition, web } from './webMotion';

/** How far the card sinks while it is being saved. */
const PRESSED = 0.96;
/** The stamp starts this big and tilted, then slams down to its resting tilt. */
const FROM = { scale: 2.6, tilt: '-20deg' };
const TILT = '-6deg';

/**
 * The feel of confirming a card: it sinks while saving, the stamp slams down and the card bounces from the blow.
 * A card that is already confirmed when drawn (the past chat) does not move.
 */
export function useStamp(confirmed: boolean, saving: boolean) {
  const card = useRef<ViewInstance>(null);
  const stamp = useRef<ViewInstance>(null);
  const was = useRef(confirmed);
  const [press] = useState(() => new Animated.Value(1));
  const [drop] = useState(() => new Animated.Value(1));

  useLayoutEffect(() => {
    if (web) return;
    Animated.spring(press, { toValue: saving ? PRESSED : 1, speed: 20, bounciness: saving ? 0 : 14, useNativeDriver: nativeDriver }).start();
  }, [saving, press]);

  useLayoutEffect(() => {
    const landed = confirmed && !was.current;
    was.current = confirmed;
    if (!landed) return;
    // Heard as the stamp comes down.
    setTimeout(() => playSound('approved'), 90);
    if (!web) {
      drop.setValue(0);
      Animated.timing(drop, { toValue: 1, duration: motion.base, useNativeDriver: nativeDriver }).start();
      return;
    }
    const mark = stamp.current as unknown as HTMLElement | null;
    mark?.animate?.(
      [
        { transform: `scale(${FROM.scale}) rotate(${FROM.tilt})`, opacity: 0 },
        { transform: `scale(0.9) rotate(${TILT})`, opacity: 1, offset: 0.7 },
        { transform: `scale(1) rotate(${TILT})`, opacity: 1 },
      ],
      { duration: motion.slow, easing: 'cubic-bezier(0.5, 0, 0.75, 0)' },
    );
    (card.current as unknown as HTMLElement | null)?.animate?.(
      // From where the card is, so nothing snaps when the blow comes.
      [{ transform: 'scale(1)' }, { transform: 'scale(0.975)', offset: 0.3 }, { transform: 'scale(1.012)', offset: 0.7 }, { transform: 'scale(1)' }],
      // Begins as the stamp touches the card.
      { duration: motion.slow, delay: motion.slow * 0.7, easing: 'ease-out' },
    );
    // Phones that can buzz from a web page do; iPhone cannot.
    Vibration.vibrate(15);
  }, [confirmed, drop]);

  const cardStyle = web
    ? ([cssTransition(motion.fast, 'ease-out'), { transform: [{ scale: saving ? PRESSED : 1 }] }] as ViewStyle[])
    : { transform: [{ scale: press }] };
  const stampStyle = web
    ? undefined
    : {
        opacity: drop,
        transform: [
          { scale: drop.interpolate({ inputRange: [0, 1], outputRange: [FROM.scale, 1] }) },
          { rotate: drop.interpolate({ inputRange: [0, 1], outputRange: [FROM.tilt, TILT] }) },
        ],
      };

  return { card, stamp, cardStyle, stampStyle };
}
