import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { type LayoutChangeEvent, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { fontFamily, palette, radius } from '@/theme';
import { ChevronIcon } from './icons';
import { ThemedText } from './themed-text';

/** `label` and `year` are shown in the pill as "Nov 2026"; `full` is the name read out and used in labels. */
export type MonthOption = { key: string; label: string; year: string; full: string };

type Props = {
  months: MonthOption[];
  selectedKey: string;
  onSelect: (key: string) => void;
  /** For a light page. Without it the pills are for the dark hero. */
  light?: boolean;
};

/** One month's slot on the track: the pill plus the gap to the next. */
const ITEM = 92;
const PILL_WIDTH = 86;
const PILL_HEIGHT = 42;
/** The track shows the picked month and one neighbour each side. */
const VISIBLE = 3;
const ARROW = 30;
const SETTLE_MS = 140;
/** Scroll events caused by our own scrollTo must not pick a month. */
const PROGRAMMATIC_MS = 900;
/** How bright a month is by its distance from the picked one: the neighbours peek in, the rest fade out. */
const FADE = [1, 0.55, 0.2];

/**
 * Month cycle on the hero. Every month is its own three letter glass pill on a track; the picked one is the bright
 * pill in the middle and the arrows sit right beside it. Drag the track, tap a month or use the arrows.
 */
export function MonthSlider({ months, selectedKey, onSelect, light }: Props) {
  const scroll = useRef<{ scrollTo: (options: { x: number; animated?: boolean }) => void } | null>(null);
  const settle = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lockedUntil = useRef(0);
  const positioned = useRef(false);
  const focused = useRef(true);
  const [width, setWidth] = useState(0);
  const index = Math.max(0, months.findIndex((m) => m.key === selectedKey));
  const sidePad = Math.max(0, (width - ITEM) / 2);

  // Keep the track centred on the picked month, whoever picked it (drag, tap or arrow).
  function moveTo(i: number, animated: boolean) {
    lockedUntil.current = Date.now() + PROGRAMMATIC_MS;
    scroll.current?.scrollTo({ x: i * ITEM, animated });
  }
  useEffect(() => {
    if (width === 0) return;
    // The first jump is instant and repeated a few times: the web scroll box can still be sizing itself
    // after the side padding applies, and a jump made too early is silently dropped.
    const first = !positioned.current;
    positioned.current = true;
    const delays = first ? [50, 250, 600] : [50];
    const timers = delays.map((ms) => setTimeout(() => moveTo(index, !first), ms));
    return () => timers.forEach(clearTimeout);
  }, [index, width]);
  useEffect(() => () => void (settle.current && clearTimeout(settle.current)), []);
  // Coming back from a page over this one, the web scroll box can move by itself. That is not a pick:
  // lock, then centre the picked month again.
  useFocusEffect(
    useCallback(() => {
      focused.current = true;
      let timer: ReturnType<typeof setTimeout> | undefined;
      if (positioned.current) {
        lockedUntil.current = Date.now() + PROGRAMMATIC_MS;
        timer = setTimeout(() => moveTo(index, false), 350);
      }
      return () => {
        focused.current = false;
        clearTimeout(timer);
      };
    }, [index]),
  );

  function onScroll(x: number) {
    // A page left behind must not move the cycle the others share.
    if (!focused.current || Date.now() < lockedUntil.current) return;
    const nearest = Math.min(months.length - 1, Math.max(0, Math.round(x / ITEM)));
    if (nearest !== index) onSelect(months[nearest].key);
    if (settle.current) clearTimeout(settle.current);
    settle.current = setTimeout(() => moveTo(nearest, true), SETTLE_MS);
  }

  function step(delta: number) {
    const target = months[index + delta];
    if (target) onSelect(target.key);
  }

  return (
    <View style={styles.wrap} accessibilityLabel="Month cycle">
      <Arrow light={light} direction="left" label="Previous month" disabled={index === 0} onPress={() => step(-1)} />
      <View style={styles.track}>
        <ScrollView
          ref={(node) => {
            scroll.current = node;
          }}
          horizontal
          showsHorizontalScrollIndicator={false}
          scrollEventThrottle={16}
          decelerationRate="fast"
          snapToInterval={ITEM}
          onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width)}
          onScroll={(e) => onScroll(e.nativeEvent.contentOffset.x)}
          contentContainerStyle={{ paddingHorizontal: sidePad }}
        >
          {months.map((m, i) => {
            const selected = i === index;
            return (
              <Pressable
                key={m.key}
                accessibilityRole="button"
                accessibilityLabel={`Month ${m.full}`}
                accessibilityState={{ selected }}
                onPress={() => onSelect(m.key)}
                style={[styles.slot, { opacity: FADE[Math.abs(i - index)] ?? 0 }]}
              >
                <View
                  style={[
                    styles.pill,
                    light ? (selected ? styles.lightSelected : styles.lightIdle) : selected ? [styles.pillSelected, glass] : styles.pillIdle,
                  ]}
                >
                  {selected && !light ? <Sheen /> : null}
                  <ThemedText
                    style={[styles.text, selected && styles.textSelected, light && (selected ? styles.lightTextSelected : styles.lightText)]}
                    numberOfLines={1}
                  >
                    {m.label} {m.year}
                  </ThemedText>
                </View>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>
      <Arrow light={light} direction="right" label="Next month" disabled={index === months.length - 1} onPress={() => step(1)} />
    </View>
  );
}

/** The bright top edge that makes the picked pill look like glass. */
function Sheen() {
  return (
    <Svg width="100%" height="100%" style={StyleSheet.absoluteFill} pointerEvents="none">
      <Defs>
        <LinearGradient id="sheen" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#FFFFFF" stopOpacity="0.34" />
          <Stop offset="0.5" stopColor="#FFFFFF" stopOpacity="0.04" />
          <Stop offset="1" stopColor="#FFFFFF" stopOpacity="0.1" />
        </LinearGradient>
      </Defs>
      <Rect x="0" y="0" width="100%" height="100%" fill="url(#sheen)" />
    </Svg>
  );
}

function Arrow({ direction, label, disabled, onPress, light }: { direction: 'left' | 'right'; label: string; disabled: boolean; onPress: () => void; light?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      hitSlop={10}
      onPress={onPress}
      style={[styles.arrow, disabled && styles.arrowDisabled]}
    >
      <ChevronIcon direction={direction} size={18} color={light ? palette.brand : palette.onBrandMuted} />
    </Pressable>
  );
}

/**
 * The last `count` months up to and including `now`, oldest first, named in full English. A key is the month a cycle
 * starts in; `shift` months later is the one it is named after.
 */
export function recentMonths(now: Date, count: number, shift = 0): MonthOption[] {
  const names = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  return Array.from({ length: count }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - (count - 1 - i), 1);
    const named = new Date(d.getFullYear(), d.getMonth() + shift, 1);
    const name = names[named.getMonth()];
    return { key: `${d.getFullYear()}-${d.getMonth() + 1}`, label: name.slice(0, 3), year: String(named.getFullYear()), full: `${name} ${named.getFullYear()}` };
  });
}

const glass = Platform.select({
  web: { backdropFilter: 'blur(16px) saturate(1.6)', WebkitBackdropFilter: 'blur(16px) saturate(1.6)' } as object,
  default: {},
});

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', height: PILL_HEIGHT },
  track: { width: ITEM * VISIBLE },
  slot: { width: ITEM, height: PILL_HEIGHT, alignItems: 'center', justifyContent: 'center' },
  pill: {
    width: PILL_WIDTH,
    height: PILL_HEIGHT,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.full,
    borderWidth: 1,
  },
  pillIdle: { borderColor: 'rgba(255, 255, 255, 0.12)', backgroundColor: 'rgba(255, 255, 255, 0.05)' },
  pillSelected: {
    borderColor: 'rgba(255, 255, 255, 0.3)',
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    boxShadow: '0 6px 18px rgba(0, 0, 0, 0.35), inset 0 1px 0 rgba(255, 255, 255, 0.35)',
  },
  text: { fontFamily: fontFamily.bodyMedium, fontSize: 14, lineHeight: 18, color: palette.onBrandMuted },
  textSelected: { fontFamily: fontFamily.headingSemiBold, color: palette.onBrand },
  lightIdle: { borderColor: palette.appBorder, backgroundColor: palette.surface },
  lightSelected: { borderColor: palette.brand, backgroundColor: palette.brand },
  lightText: { color: palette.textMuted },
  lightTextSelected: { color: palette.onBrand },
  arrow: { width: ARROW, height: PILL_HEIGHT, alignItems: 'center', justifyContent: 'center' },
  arrowDisabled: { opacity: 0.25 },
});
