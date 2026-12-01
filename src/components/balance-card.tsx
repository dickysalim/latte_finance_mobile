import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Animated, Easing, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { formatRupiah } from '@/lib/money';
import { nativeDriver } from '@/lib/nativeDriver';
import { fontFamily, maxContentWidth, motion, palette, radius, spacing } from '@/theme';
import { HeroBackdrop } from './hero-backdrop';
import { BellIcon, EyeIcon, SwapIcon } from './icons';
import { ThemedText } from './themed-text';

type Props = {
  title: 'Net Balance' | 'Net Worth';
  /** Tapping the title flips between the two. */
  onSwitch: () => void;
  /** The shown cycle's first month, "2026-11-01". Moving to another slides the figures in from that side. */
  cycle?: string;
  /** Whole rupiah. null while it is still being read. */
  amount: number | null;
  /** What the shown cycle added or took off. null while it is still being read. */
  changeFromLastMonth: number | null;
  /** Invites waiting: the bell carries a dot. */
  waiting?: number;
  onBell?: () => void;
  /** Shown under the change line, inside the hero. */
  children?: ReactNode;
};

const UP = '#8EE3A8';
const DOWN = '#FF9C94';
/** How far the figures travel in when the cycle changes. */
const SLIDE = 64;

/**
 * Runs from 0 to 1 each time `key` changes, not when it first appears. `forward` says whether the new key sorts after
 * the old one.
 */
function useEntrance(key: string, duration: number, easing: (t: number) => number) {
  const [progress] = useState(() => new Animated.Value(1));
  const [last, setLast] = useState({ key, forward: true });
  if (last.key !== key) setLast({ key, forward: key > last.key });
  const entered = useRef(key);
  // Before the paint, so the new content is never seen in place first.
  useLayoutEffect(() => {
    const before = entered.current;
    entered.current = key;
    if (!before || before === key) return;
    progress.setValue(0);
    Animated.timing(progress, { toValue: 1, duration, easing, useNativeDriver: nativeDriver }).start();
  }, [duration, easing, key, progress]);
  return { progress, forward: last.forward };
}

type Face = { title: Props['title']; amount: number | null; changeFromLastMonth: number | null };

/**
 * The face to draw and how far it is turned. When the title changes, the old face turns edge-on, is swapped there, and
 * the new one turns in from the other side. -1 and 1 are edge-on, 0 is flat.
 */
function useFlip(next: Face) {
  const [turn] = useState(() => new Animated.Value(0));
  const [held, setHeld] = useState(next);
  const same = held.title === next.title;
  // Figures that change under the same title show at once.
  if (same && (held.amount !== next.amount || held.changeFromLastMonth !== next.changeFromLastMonth)) setHeld(next);

  const latest = useRef(next);
  useLayoutEffect(() => {
    latest.current = next;
  });
  const first = useRef(true);
  useLayoutEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const half = Animated.timing(turn, {
      toValue: same ? 0 : 1,
      duration: same ? FLIP_IN : FLIP_OUT,
      easing: same ? Easing.out(Easing.cubic) : Easing.in(Easing.cubic),
      useNativeDriver: nativeDriver,
    });
    half.start(({ finished }) => {
      if (!finished || same) return;
      turn.setValue(-1);
      setHeld(latest.current);
    });
    return () => half.stop();
  }, [same, turn]);

  const rotate = [{ perspective: 400 }, { rotateX: turn.interpolate({ inputRange: [-1, 0, 1], outputRange: ['-90deg', '0deg', '90deg'] }) }];
  return { face: same ? next : held, rotate };
}

const FLIP_OUT = 220;
const FLIP_IN = 320;
const SLIDE_EASING = Easing.out(Easing.cubic);

/** Espresso hero at the top of Home: Net Balance or Net Worth, the headline number and the change since last month. */
export function BalanceHero({ title: nextTitle, onSwitch, cycle = '', amount: nextAmount, changeFromLastMonth: nextChange, waiting = 0, onBell, children }: Props) {
  const insets = useSafeAreaInsets();
  const [hidden, setHidden] = useState(false);
  // Switching between the two flips the title and figures over; another cycle slides the figures in.
  const { face, rotate } = useFlip({ title: nextTitle, amount: nextAmount, changeFromLastMonth: nextChange });
  const { title, amount, changeFromLastMonth } = face;
  const up = (changeFromLastMonth ?? 0) >= 0;
  const change = changeFromLastMonth === null ? 'Rp …' : `${up ? '▲ +' : '▼ -'}${formatRupiah(Math.abs(changeFromLastMonth))}`;
  const slide = useEntrance(cycle, motion.slow + 50, SLIDE_EASING);
  const flipped = { transform: rotate };
  const moved = { transform: [{ translateX: slide.progress.interpolate({ inputRange: [0, 1], outputRange: [slide.forward ? SLIDE : -SLIDE, 0] }) }, ...rotate] };

  return (
    <View style={styles.float}>
    <View style={[styles.hero, { paddingTop: insets.top + spacing.md }]}>
      <HeroBackdrop />
      <View style={styles.inner}>
        <View style={styles.topRow}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={waiting ? `Notifications, ${waiting} waiting` : 'Notifications'}
            onPress={onBell}
            style={styles.bell}
          >
            <BellIcon color={palette.onBrand} />
            {waiting ? <View style={styles.dot} /> : null}
          </Pressable>
        </View>
        <View style={styles.body}>
          <View style={styles.labelRow}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Switch to ${nextTitle === 'Net Balance' ? 'Net Worth' : 'Net Balance'}`}
              hitSlop={10}
              onPress={onSwitch}
              style={styles.switch}
            >
              <Animated.View style={flipped}>
                <ThemedText style={styles.label}>{title}</ThemedText>
              </Animated.View>
              <SwapIcon color={palette.onBrandMuted} size={16} />
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={hidden ? 'Show balance' : 'Hide balance'}
              hitSlop={10}
              onPress={() => setHidden((h) => !h)}
            >
              <EyeIcon color={palette.onBrandMuted} off={hidden} />
            </Pressable>
          </View>
          <Animated.View style={moved}>
            <ThemedText accessibilityLabel={hidden ? 'Balance hidden' : undefined} style={styles.amount}>
              {hidden ? 'Rp ••••••' : amount === null ? 'Rp …' : formatRupiah(amount)}
            </ThemedText>
          </Animated.View>
          <View style={styles.changePill}>
            <Animated.View style={moved}>
              <ThemedText style={[styles.change, { color: up ? UP : DOWN }]}>
                {hidden ? '••••' : change}
              </ThemedText>
            </Animated.View>
            <ThemedText style={styles.changeNote}>compared to last month</ThemedText>
          </View>
        </View>
        {children}
      </View>
    </View>
    </View>
  );
}

const styles = StyleSheet.create({
  /** Carries the drop shadow: the hero itself clips (overflow hidden), which would cut it off. */
  float: {
    width: '100%',
    borderBottomLeftRadius: 36,
    borderBottomRightRadius: 36,
    borderCurve: 'continuous',
    backgroundColor: palette.brand,
    boxShadow: '0 8px 20px rgba(0, 0, 0, 0.22)',
    zIndex: 1,
  },
  hero: {
    width: '100%',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.xl,
    borderBottomLeftRadius: 36,
    borderBottomRightRadius: 36,
    borderCurve: 'continuous',
    overflow: 'hidden',
    backgroundColor: palette.brand,
  },
  inner: { width: '100%', maxWidth: maxContentWidth },
  topRow: { alignItems: 'flex-end' },
  bell: {
    width: 46,
    height: 46,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.18)',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    boxShadow: '0 4px 12px rgba(0, 0, 0, 0.25)',
  },
  dot: { position: 'absolute', top: 10, right: 11, width: 10, height: 10, borderRadius: radius.full, backgroundColor: DOWN },
  body: { alignItems: 'center', gap: spacing.sm, paddingTop: spacing.xs, paddingBottom: spacing.lg },
  labelRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: 38 },
  switch: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  label: { fontFamily: fontFamily.bodyMedium, fontSize: 16, color: palette.onBrandMuted },
  amount: { fontFamily: fontFamily.headingBold, fontSize: 40, lineHeight: 48, letterSpacing: -0.8, color: palette.onBrand, textAlign: 'center' },
  changePill: { alignItems: 'center', gap: 2 },
  change: { fontFamily: fontFamily.bodyMedium, fontSize: 15 },
  changeNote: { fontFamily: fontFamily.body, fontSize: 13, color: palette.onBrandMuted },
});
