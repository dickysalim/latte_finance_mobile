import { useEffect, useState } from 'react';
import { Animated, StyleSheet } from 'react-native';

import { lightFeel } from '@/lib/haptics';
import { easing, reducedMotion } from '@/lib/motion';
import { nativeDriver } from '@/lib/nativeDriver';
import { playSound } from '@/lib/sound';
import { colors, fontFamily, palette, radius } from '@/theme';
import { ThemedText } from '../themed-text';

const TONES = { good: palette.success, bad: palette.error, grey: colors.passedText };
const DROP = 320;
/** A beat before it starts to fall. */
const BEAT = 80;

/** A word stamped on something finished. With `landing` it comes down on it, heard and felt, after `delay`. */
export function Stamp({ label, tone = 'good', landing, delay = 0 }: { label: string; tone?: keyof typeof TONES; landing?: boolean; delay?: number }) {
  const [drop] = useState(() => new Animated.Value(landing && !reducedMotion() ? 0 : 1));
  useEffect(() => {
    if (!landing) return;
    const still = reducedMotion();
    drop.setValue(still ? 1 : 0);
    const run = Animated.timing(drop, { toValue: 1, delay: still ? 0 : delay + BEAT, duration: still ? 0 : DROP, easing: easing('quiet'), useNativeDriver: nativeDriver });
    const heard = setTimeout(() => {
      playSound(label === 'WRITTEN OFF' ? 'write_off' : 'approved');
      lightFeel();
    }, delay + 90);
    run.start();
    return () => {
      clearTimeout(heard);
      run.stop();
    };
  }, [landing, delay, drop, label]);
  const ink = TONES[tone];
  return (
    <Animated.View
      style={[
        styles.stamp,
        { borderColor: ink, opacity: drop },
        { transform: [{ scale: drop.interpolate({ inputRange: [0, 1], outputRange: [2.4, 1] }) }, { rotate: drop.interpolate({ inputRange: [0, 1], outputRange: ['-18deg', '-8deg'] }) }] },
      ]}
    >
      <ThemedText style={[styles.text, { color: ink }]}>{label}</ThemedText>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  stamp: { minWidth: 80, height: 30, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8, borderWidth: 2, borderRadius: radius.md },
  // The letter space after the last letter is given back in front, so the word sits in the middle.
  text: { fontFamily: fontFamily.bodyBold, fontSize: 11, lineHeight: 14, letterSpacing: 1.5, paddingLeft: 1.5 },
});
