import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, View, type ViewInstance } from 'react-native';

import { Emphasis } from '@/lib/emphasis';
import type { KingSolState } from '@/lib/useKingSol';
import { nativeDriver } from '@/lib/nativeDriver';
import { web } from '@/lib/webMotion';
import { colors, fontFamily, maxContentWidth, palette, radius } from '@/theme';
import { ThemedText } from '../themed-text';
import { ART_HEIGHT, SIZE } from './art';
import { SolArt } from './art-view';

/** King Sol standing over the message field, speaking from the box in front of him. His upper part lies over the chat. */
export function Dialogue({ sol }: { sol: KingSolState }) {
  // He keeps one size, keyboard or not.
  const { box } = SIZE;
  const { mood, talk, look } = sol;
  const order = useMemo(() => ({ mood, talk, look }), [mood, talk, look]);
  return (
    <View style={[styles.dock, { height: box }]}>
      <View pointerEvents="none" style={styles.art}>
        <SolArt order={order} />
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel="Poke King Sol" onPress={sol.poke} style={[styles.him, SIZE.window, { bottom: box - 2 }]} />
      <Pressable accessibilityRole="button" accessibilityLabel="King Sol says" onPress={sol.turn} style={[styles.box, { height: box }]}>
        <View style={[styles.name, styles.untouched]}>
          <ThemedText style={styles.nameText}>King Sol</ThemedText>
        </View>
        <View style={styles.words}>
          {sol.thinking ? (
            <Dots />
          ) : (
            // What is still to be typed holds its place unseen, so words never jump to the next line.
            <ThemedText style={styles.line} accessibilityLiveRegion="polite">
              <Emphasis of={sol.line} style={styles.line} shown={sol.shown} rest={styles.unseen} />
            </ThemedText>
          )}
        </View>
        {sol.more ? <ThemedText style={styles.more}>▼</ThemedText> : null}
      </Pressable>
    </View>
  );
}

const BEAT = 900;
/** When in a beat each dot rises, peaks and lands. */
const hop = (i: number) => [0, i * 0.15, i * 0.15 + 0.2, i * 0.15 + 0.4, 1];
const LIFT = [0, 0, -5, 0, 0];

/** Three dots bouncing while he thinks. */
function Dots() {
  const [beat] = useState(() => new Animated.Value(0));
  const row = useRef<ViewInstance>(null);
  useEffect(() => {
    if (web) {
      // The browser runs the bounce, so it does not stutter while the reply is being drawn.
      const dots = Array.from((row.current as unknown as HTMLElement | null)?.children ?? []) as HTMLElement[];
      const runs = dots.map((dot, i) => dot.animate?.(hop(i).map((offset, n) => ({ offset, transform: `translateY(${LIFT[n]}px)` })), { duration: BEAT, iterations: Infinity }));
      return () => runs.forEach((run) => run?.cancel());
    }
    const run = Animated.loop(Animated.timing(beat, { toValue: 1, duration: BEAT, easing: Easing.linear, useNativeDriver: nativeDriver }));
    run.start();
    return () => run.stop();
  }, [beat]);
  return (
    <View ref={row} style={styles.dots} accessibilityLabel="Solms is replying">
      {[0, 1, 2].map((i) => (
        <Animated.View key={i} style={[styles.dot, !web && { transform: [{ translateY: beat.interpolate({ inputRange: hop(i), outputRange: LIFT }) }] }]} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  dock: { width: '100%', maxWidth: maxContentWidth, alignSelf: 'center', zIndex: 2 },
  art: { position: 'absolute', left: 0, right: 0, bottom: 0, height: ART_HEIGHT },
  him: { position: 'absolute', left: 8 },
  box: { position: 'absolute', left: 10, right: 10, bottom: 0 },
  untouched: { pointerEvents: 'none' },
  name: { position: 'absolute', right: 16, top: -12, height: 23, justifyContent: 'center', paddingHorizontal: 12, borderRadius: radius.full, backgroundColor: palette.brand },
  nameText: { fontFamily: fontFamily.headingBold, fontSize: 11.5, lineHeight: 15, letterSpacing: 0.3, color: palette.onBrand },
  words: { position: 'absolute', left: 17, right: 17, top: 18, bottom: 10, overflow: 'hidden' },
  line: { fontFamily: fontFamily.body, fontSize: 13, lineHeight: 19, color: palette.textHeading },
  unseen: { color: 'transparent' },
  more: { position: 'absolute', right: 14, bottom: 4, fontSize: 10, color: palette.textHeading },
  dots: { flexDirection: 'row', gap: 4, paddingTop: 7 },
  dot: { width: 6, height: 6, borderRadius: radius.full, backgroundColor: colors.latte400 },
});
