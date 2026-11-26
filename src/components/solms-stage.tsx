import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Ellipse, Line, Path, Rect } from 'react-native-svg';

import { MOOD_CAPTION, type SolmsMood } from '@/lib/solmsMock';
import { palette, spacing } from '@/theme';
import { ThemedText } from './themed-text';

/** Illustration colours. Solms is a latte cup. */
const INK = '#2B2118';
const CUP = '#FFF8EC';
const CUP_EDGE = '#C9A77C';
const COFFEE = '#A9744F';
const FOAM = '#F3E2C7';
const BLUSH = '#F2A68C';
const SWEAT = '#6EC1F2';
const PAPER = '#FFFFFF';

/** How long one swing of the mood's movement takes, in ms. */
const BEAT: Record<SolmsMood, number> = { idle: 1600, greeting: 420, panicking: 90, noting: 260, writing: 320, searching: 900 };

/** The window keeps this size whatever happens around it, keyboard or not. */
const STAGE_HEIGHT = 130;
/** The chat sheet lies over this much of the window's bottom edge. */
export const STAGE_OVERLAP = 24;
/** How much the 200 x 140 drawing is enlarged inside the window. */
const SCALE = 0.7;

type Props = {
  mood: SolmsMood;
  /** The window runs up under the status bar, so it grows by that much. */
  topInset?: number;
};

/** Solms' stage: the character on the left acting out what he is doing, with a line on the right saying it. */
export function SolmsStage({ mood, topInset = 0 }: Props) {
  const t = useSharedValue(0);

  useEffect(() => {
    t.value = 0;
    t.value = withRepeat(withTiming(1, { duration: BEAT[mood], easing: Easing.inOut(Easing.quad) }), -1, true);
    return () => cancelAnimation(t);
  }, [mood, t]);

  // The whole character: breathes when idle, hops when greeting, trembles when panicking.
  const body = useAnimatedStyle(() => {
    if (mood === 'panicking') return { transform: [{ translateX: (t.value - 0.5) * 7 }, { translateY: 0 }, { rotate: `${(t.value - 0.5) * 4}deg` }] };
    const lift = mood === 'greeting' ? 7 : 3;
    return { transform: [{ translateX: 0 }, { translateY: -t.value * lift }, { rotate: '0deg' }] };
  });
  // The thing in his hand.
  const prop = useAnimatedStyle(() => {
    const v = t.value;
    if (mood === 'greeting') return { transform: [{ translateX: 0 }, { translateY: 0 }, { rotate: `${-18 + v * 36}deg` }] };
    if (mood === 'searching') return { transform: [{ translateX: -26 + v * 34 }, { translateY: v * 8 }, { rotate: '0deg' }] };
    if (mood === 'noting') return { transform: [{ translateX: v * 12 }, { translateY: v * -3 }, { rotate: '0deg' }] };
    if (mood === 'writing') return { transform: [{ translateX: 0 }, { translateY: v * 7 }, { rotate: '0deg' }] };
    return { transform: [{ translateX: 0 }, { translateY: v * 5 }, { rotate: '0deg' }] };
  });

  return (
    <View style={[styles.stage, { height: STAGE_HEIGHT + topInset }]}>
      <View style={{ width: 200 * SCALE, height: 140 * SCALE }} accessible={false}>
        <View style={[styles.canvas, { transform: [{ scale: SCALE }] }]}>
          {mood === 'searching' ? <Papers /> : null}
          <Animated.View style={[styles.fill, body]}>
            <Cup mood={mood} />
          </Animated.View>
          {mood === 'noting' ? <Notepad /> : null}
          {mood === 'writing' ? <Screen /> : null}
          {mood === 'greeting' ? (
            <Animated.View style={[styles.hand, prop]}>
              <Hand />
            </Animated.View>
          ) : null}
          {mood === 'noting' ? (
            <Animated.View style={[styles.pencil, prop]}>
              <Pencil />
            </Animated.View>
          ) : null}
          {mood === 'writing' ? (
            <Animated.View style={[styles.finger, prop]}>
              <Hand />
            </Animated.View>
          ) : null}
          {mood === 'searching' ? (
            <Animated.View style={[styles.lens, prop]}>
              <Magnifier />
            </Animated.View>
          ) : null}
          {mood === 'panicking' ? (
            <Animated.View style={[styles.fill, prop]}>
              <Sweat />
            </Animated.View>
          ) : null}
        </View>
      </View>
      <ThemedText variant="caption" accessibilityLiveRegion="polite" style={styles.caption}>
        {MOOD_CAPTION[mood]}
      </ThemedText>
    </View>
  );
}

const line = { stroke: INK, strokeWidth: 3, strokeLinecap: 'round', fill: 'none' } as const;

function Face({ mood }: { mood: SolmsMood }) {
  if (mood === 'greeting') {
    return (
      <>
        <Path d="M78 72q7-9 14 0M112 72q7-9 14 0" {...line} />
        <Path d="M90 86q12 18 24 0Z" fill={INK} />
      </>
    );
  }
  if (mood === 'panicking') {
    return (
      <>
        <Circle cx="85" cy="70" r="9" fill={PAPER} stroke={INK} strokeWidth="2.5" />
        <Circle cx="119" cy="70" r="9" fill={PAPER} stroke={INK} strokeWidth="2.5" />
        <Circle cx="85" cy="70" r="2.5" fill={INK} />
        <Circle cx="119" cy="70" r="2.5" fill={INK} />
        <Path d="M76 55l15 5M128 55l-15 5" {...line} />
        <Ellipse cx="102" cy="94" rx="9" ry="11" fill={INK} />
      </>
    );
  }
  if (mood === 'noting' || mood === 'writing') {
    // Eyes down on the work.
    return (
      <>
        <Path d="M78 70h14M112 70h14" {...line} />
        <Circle cx="85" cy="74" r="3.5" fill={INK} />
        <Circle cx="119" cy="74" r="3.5" fill={INK} />
        <Path d="M95 88q7 5 14 0" {...line} />
      </>
    );
  }
  if (mood === 'searching') {
    return (
      <>
        <Circle cx="85" cy="72" r="4" fill={INK} />
        <Circle cx="119" cy="72" r="7" fill={INK} />
        <Path d="M76 60h16M111 56q9-5 17 1" {...line} />
        <Circle cx="101" cy="90" r="4" fill={INK} />
      </>
    );
  }
  return (
    <>
      <Circle cx="85" cy="72" r="4.5" fill={INK} />
      <Circle cx="119" cy="72" r="4.5" fill={INK} />
      <Path d="M92 86q10 9 20 0" {...line} />
    </>
  );
}

function Cup({ mood }: { mood: SolmsMood }) {
  return (
    <Svg width="200" height="140" viewBox="0 0 200 140">
      <Path d="M144 62h6a17 17 0 0 1 0 34h-9" fill="none" stroke={CUP_EDGE} strokeWidth="9" strokeLinecap="round" />
      <Path d="M58 42h88v52a30 30 0 0 1-30 30H88a30 30 0 0 1-30-30Z" fill={CUP} stroke={CUP_EDGE} strokeWidth="3" />
      <Ellipse cx="102" cy="42" rx="44" ry="10" fill={COFFEE} stroke={CUP_EDGE} strokeWidth="3" />
      <Path d="M82 42q10-8 20 0 10 8 20 0" fill="none" stroke={FOAM} strokeWidth="4" strokeLinecap="round" />
      {mood === 'panicking' ? null : <Path d="M88 26q-6-8 0-15M104 24q-6-9 0-18M120 26q-6-8 0-15" fill="none" stroke={CUP_EDGE} strokeWidth="3" strokeLinecap="round" opacity="0.6" />}
      <Ellipse cx="73" cy="86" rx="7" ry="4" fill={BLUSH} opacity="0.8" />
      <Ellipse cx="131" cy="86" rx="7" ry="4" fill={BLUSH} opacity="0.8" />
      <Face mood={mood} />
    </Svg>
  );
}

function Hand() {
  return (
    <Svg width="36" height="40" viewBox="0 0 36 40">
      <Path d="M18 38V24" stroke={CUP_EDGE} strokeWidth="6" strokeLinecap="round" />
      <Circle cx="18" cy="16" r="11" fill={CUP} stroke={CUP_EDGE} strokeWidth="3" />
    </Svg>
  );
}

function Sweat() {
  return (
    <Svg width="200" height="140" viewBox="0 0 200 140">
      <Path d="M44 46q-10 14 0 18 10-4 0-18ZM162 30q-9 13 0 17 9-4 0-17ZM36 82q-7 10 0 13 7-3 0-13Z" fill={SWEAT} />
      <Path d="M70 20l-8-10M134 20l8-10M102 14V3" {...line} />
    </Svg>
  );
}

function Notepad() {
  return (
    <Svg width="52" height="47" viewBox="0 0 62 56" style={styles.pad}>
      <Rect x="2" y="4" width="58" height="50" rx="5" fill={PAPER} stroke={INK} strokeWidth="2.5" />
      <Line x1="2" y1="14" x2="60" y2="14" stroke={COFFEE} strokeWidth="3" />
      <Path d="M11 24h38M11 33h30M11 42h22" stroke={palette.brand} strokeWidth="3" strokeLinecap="round" />
    </Svg>
  );
}

function Pencil() {
  return (
    <Svg width="34" height="34" viewBox="0 0 34 34">
      <Path d="M4 30l3-10L24 3l7 7-17 17Z" fill="#F4C245" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
    </Svg>
  );
}

/** The app he is writing into. */
function Screen() {
  return (
    <Svg width="54" height="76" viewBox="0 0 54 76" style={styles.phone}>
      <Rect x="2" y="2" width="50" height="72" rx="9" fill={PAPER} stroke={INK} strokeWidth="3" />
      <Rect x="8" y="9" width="38" height="14" rx="4" fill={palette.brand} />
      <Path d="M10 33h22M10 44h22M10 55h16" stroke={CUP_EDGE} strokeWidth="3.5" strokeLinecap="round" />
      <Path d="M38 32l3 3 5-6M38 43l3 3 5-6" stroke={palette.success} strokeWidth="3" fill="none" strokeLinecap="round" />
    </Svg>
  );
}

function Papers() {
  return (
    <Svg width="200" height="140" viewBox="0 0 200 140" style={styles.fill}>
      <Rect x="14" y="50" width="42" height="54" rx="4" fill={PAPER} stroke={CUP_EDGE} strokeWidth="2.5" transform="rotate(-14 35 77)" />
      <Rect x="152" y="44" width="40" height="52" rx="4" fill={PAPER} stroke={CUP_EDGE} strokeWidth="2.5" transform="rotate(12 172 70)" />
      <Path d="M22 66l24-6M25 76l24-6M160 62l24 5M158 73l24 5" stroke={CUP_EDGE} strokeWidth="3" strokeLinecap="round" />
    </Svg>
  );
}

function Magnifier() {
  return (
    <Svg width="52" height="52" viewBox="0 0 52 52">
      <Circle cx="21" cy="21" r="17" fill="rgba(110, 193, 242, 0.28)" stroke={INK} strokeWidth="4" />
      <Path d="M34 34l13 13" stroke={INK} strokeWidth="7" strokeLinecap="round" />
    </Svg>
  );
}

const styles = StyleSheet.create({
  stage: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', gap: spacing.sm, paddingBottom: STAGE_OVERLAP + spacing.xs, paddingLeft: spacing.xl, paddingRight: spacing.md, overflow: 'hidden', backgroundColor: palette.surfacePressed },
  canvas: { position: 'absolute', width: 200, height: 140, transformOrigin: 'top left' },
  fill: { position: 'absolute', left: 0, top: 0, width: 200, height: 140 },
  hand: { position: 'absolute', left: 24, top: 46, transformOrigin: 'bottom' },
  pad: { position: 'absolute', left: 76, top: 93 },
  pencil: { position: 'absolute', left: 108, top: 82 },
  phone: { position: 'absolute', left: 140, top: 62 },
  finger: { position: 'absolute', left: 124, top: 82 },
  lens: { position: 'absolute', left: 114, top: 48 },
  // Level with the middle of the cup.
  caption: { flex: 1, maxWidth: 180, alignSelf: 'flex-end', marginBottom: 34, textAlign: 'center' },
});
