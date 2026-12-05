import { useLayoutEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, View, type StyleProp, type TextStyle } from 'react-native';

import { reducedMotion } from '@/lib/motion';
import { nativeDriver } from '@/lib/nativeDriver';
import { ThemedText } from '../themed-text';

const OUT = 120;
const IN = 200;
const GAP = 90;

/**
 * A figure whose characters flip over one by one when `turn` changes, Balance to Worth and back. Any other change of
 * the text shows at once. Read out as one piece.
 */
export function FlipFigure({ text, turn, style }: { text: string; turn: string; style: StyleProp<TextStyle> }) {
  const [held, setHeld] = useState({ text, turn });
  if ((held.turn === turn || reducedMotion()) && (held.text !== text || held.turn !== turn)) setHeld({ text, turn });
  const [phase] = useState(() => new Animated.Value(1));
  const [coming, setComing] = useState(false);
  const latest = useRef(text);
  useLayoutEffect(() => {
    latest.current = text;
  });

  // Until the old characters are edge-on, they are the ones on show.
  const flipping = held.turn !== turn;
  useLayoutEffect(() => {
    if (!flipping) return;
    phase.setValue(0);
    const out = Animated.timing(phase, { toValue: 1, duration: OUT, easing: Easing.out(Easing.quad), useNativeDriver: nativeDriver });
    out.start(({ finished }) => {
      if (!finished) return;
      phase.setValue(0);
      setHeld({ text: latest.current, turn });
      setComing(true);
      Animated.timing(phase, { toValue: 1, duration: IN + GAP, easing: Easing.out(Easing.cubic), useNativeDriver: nativeDriver }).start(() => setComing(false));
    });
    return () => out.stop();
  }, [flipping, turn, phase]);

  // At rest it is one piece of text; it only comes apart to flip.
  if (!flipping && !coming) return <ThemedText style={style}>{held.text}</ThemedText>;
  const letters = [...held.text];
  // Each character starts a little after the one before it, all within the same time.
  const lag = Math.min(18, 180 / Math.max(1, letters.length)) / (IN + GAP);
  return (
    <View style={styles.row} accessible accessibilityLabel={held.text}>
      {letters.map((letter, i) => {
        const from = Math.min(0.6, i * lag);
        const at = phase.interpolate({ inputRange: [0, from, Math.min(1, from + 0.4), 1], outputRange: [0, 0, 1, 1] });
        const rotateX = at.interpolate({ inputRange: [0, 1], outputRange: flipping ? ['0deg', '85deg'] : ['-85deg', '0deg'] });
        return (
          <Animated.View key={i} style={{ transform: [{ perspective: 500 }, { rotateX }] }}>
            <ThemedText style={style}>{letter === ' ' ? ' ' : letter}</ThemedText>
          </Animated.View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({ row: { flexDirection: 'row' } });
