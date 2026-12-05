import { useLayoutEffect, useRef, useState } from 'react';
import { Animated, Easing, type StyleProp, type TextStyle, type ViewInstance } from 'react-native';

import { reducedMotion } from '@/lib/motion';
import { nativeDriver } from '@/lib/nativeDriver';
import { web } from '@/lib/webMotion';
import { ThemedText } from '../themed-text';

const OUT = 110;
const IN = 220;
/** The whole flip, with a moment for the page to draw before it starts. */
export const FLIP_MS = OUT + IN + 60;

const tipped = (degrees: number) => ({ transform: `perspective(500px) rotateX(${degrees}deg)` });

/**
 * A figure that flips over in one piece when `turn` changes, Balance to Worth and back. Any other change of the text
 * shows at once. One view turns, moved by the browser or the native driver, so a busy JS thread does not stall it.
 */
export function FlipFigure({ text, size, turn, style }: { text: string; size: number; turn: string; style: StyleProp<TextStyle> }) {
  // The size is held with the text, so the old face does not change size as it turns away.
  const [held, setHeld] = useState({ text, size, turn });
  if ((held.turn === turn || reducedMotion()) && (held.text !== text || held.size !== size || held.turn !== turn)) setHeld({ text, size, turn });
  // -1 and 1 are edge-on, 0 faces front.
  const [angle] = useState(() => new Animated.Value(0));
  const view = useRef<ViewInstance>(null);
  const latest = useRef({ text, size });
  useLayoutEffect(() => {
    latest.current = { text, size };
  });
  // The old face has turned away, and the new one is due to come round.
  const due = useRef(false);

  // Until the old face is edge-on, it is the one on show.
  const flipping = held.turn !== turn;
  useLayoutEffect(() => {
    const coming = !flipping && due.current;
    due.current = false;
    const turned = () => {
      due.current = true;
      setHeld({ ...latest.current, turn });
    };
    if (web) {
      if (!flipping && !coming) return;
      const run = (view.current as unknown as HTMLElement | null)?.animate?.(
        flipping ? [tipped(0), tipped(90)] : [tipped(-90), tipped(0)],
        flipping ? { duration: OUT, easing: 'ease-in', fill: 'forwards' } : { duration: IN, easing: 'ease-out' },
      );
      if (flipping) {
        if (run) run.onfinish = turned;
        else turned();
      }
      return () => run?.cancel();
    }
    if (!flipping && !coming) {
      angle.setValue(0);
      return;
    }
    if (coming) angle.setValue(-1);
    const run = Animated.timing(angle, {
      toValue: flipping ? 1 : 0,
      duration: flipping ? OUT : IN,
      easing: flipping ? Easing.in(Easing.quad) : Easing.out(Easing.cubic),
      useNativeDriver: nativeDriver,
    });
    run.start(({ finished }) => {
      if (finished && flipping) turned();
    });
    return () => run.stop();
  }, [flipping, turn, angle]);

  const moving = web ? null : { transform: [{ perspective: 500 }, { rotateX: angle.interpolate({ inputRange: [-1, 1], outputRange: ['-90deg', '90deg'] }) }] };
  return (
    <Animated.View ref={view as never} style={moving}>
      <ThemedText style={[style, { fontSize: held.size }]}>{held.text}</ThemedText>
    </Animated.View>
  );
}
