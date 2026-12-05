import { useLayoutEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, View, type ViewInstance } from 'react-native';

import { MONTHS } from '@/lib/calendar';
import { lightFeel, selectionFeel } from '@/lib/haptics';
import { formatRupiah, LONG_FIGURE, shortNumber, wholeRupiah } from '@/lib/money';
import { nativeDriver } from '@/lib/nativeDriver';
import { web } from '@/lib/webMotion';
import { colors, fontFamily, palette, radius } from '@/theme';
import { ChevronIcon, EyeIcon, SwapIcon } from '../icons';
import { ThemedText } from '../themed-text';
import { FlipFigure } from './flip-figure';
import { homeCard } from './pieces';
import { WaveChart } from './wave-chart';

/** One month of the chart: the month it is named after ("2026-12"), its key, and what it changed. */
export type ChartMonth = { key: string; named: string; change: number | null };

type Props = {
  title: 'Net Balance' | 'Net Worth';
  onSwitch: () => void;
  /** Five months, oldest first, holding the picked one. */
  months: ChartMonth[];
  selectedKey: string;
  onSelect: (key: string) => void;
  /** The months on either side of the picked one; undefined at an end. */
  previous?: string;
  next?: string;
  /** null while it is still being read. */
  amount: number | null;
  change: number | null;
  hidden: boolean;
  onHide: () => void;
};

/** From a hundred million the figure is cut to M, B or T; tapping it shows every digit. */
const LONG = LONG_FIGURE;
/** Past this, the headline shrinks so it stays on one line. */
const FULL_SIZE = 36;
const LEAST_SIZE = 18;
/** The width of a digit of the headline font against its size. */
const DIGIT = 0.58;

const SLIDE_MS = 220;
const SLIDE_FAR = 14;

const signed = (v: number) => `${v < 0 ? '-' : '+'}${wholeRupiah(Math.abs(v))}`;
const monthName = (named: string) => `${MONTHS[Number(named.slice(5, 7)) - 1]} ${named.slice(0, 4)}`;

/** The top card of Home: the cycle, Net Balance or Net Worth, what the cycle changed, and the months as a wave. */
export function BalanceCard({ title, onSwitch, months, selectedKey, onSelect, previous, next, amount, change, hidden, onHide }: Props) {
  const [width, setWidth] = useState(0);
  const [full, setFull] = useState('');
  const at = Math.max(0, months.findIndex((m) => m.key === selectedKey));
  const long = amount !== null && !hidden && Math.abs(amount) >= LONG;
  // Another month or metric shortens it again.
  const shownFull = full === `${title}${selectedKey}`;
  const figure = hidden ? 'Rp ••••••' : amount === null ? 'Rp …' : long && !shownFull ? `${amount < 0 ? '-' : ''}Rp ${shortNumber(Math.abs(amount))}` : formatRupiah(Math.trunc(amount));
  const size = width ? Math.max(LEAST_SIZE, Math.min(FULL_SIZE, Math.floor((width - 44) / (figure.length * DIGIT)))) : FULL_SIZE;
  const years = new Set(months.map((m) => m.named.slice(0, 4))).size > 1;
  const monthSlide = useSlide(selectedKey);
  const figureSlide = useSlide(selectedKey);
  const pick = (key: string) => {
    if (key === selectedKey) return;
    selectionFeel();
    onSelect(key);
  };

  return (
    <View style={styles.card} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      <View style={styles.cycle}>
        <Step label="Previous month" direction="left" to={previous} onPress={pick} />
        <Animated.View {...monthSlide}>
          <ThemedText style={styles.month}>{months[at] ? monthName(months[at].named) : ' '}</ThemedText>
        </Animated.View>
        <Step label="Next month" direction="right" to={next} onPress={pick} />
      </View>

      <View style={styles.figures}>
        <View style={styles.between}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Switch to ${title === 'Net Balance' ? 'Net Worth' : 'Net Balance'}`}
            hitSlop={10}
            onPress={() => {
              selectionFeel();
              onSwitch();
            }}
            style={styles.switch}
          >
            <ThemedText style={styles.title}>{title}</ThemedText>
            <SwapIcon color={palette.textMuted} size={16} />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={hidden ? 'Show balance' : 'Hide balance'}
            hitSlop={10}
            onPress={() => {
              lightFeel();
              onHide();
            }}
          >
            <EyeIcon color={palette.textHint} off={hidden} />
          </Pressable>
        </View>
        <Animated.View {...figureSlide}>
          <Pressable
            disabled={!long}
            accessibilityRole={long ? 'button' : undefined}
            accessibilityLabel={hidden ? 'Balance hidden' : long ? `${formatRupiah(Math.trunc(amount!))}, tap to ${shownFull ? 'shorten' : 'see in full'}` : undefined}
            onPress={() => setFull(shownFull ? '' : `${title}${selectedKey}`)}
            style={styles.figureLine}
          >
            <FlipFigure text={figure} turn={title} style={[styles.figure, { fontSize: size }, !hidden && (amount ?? 0) < 0 && styles.down]} />
          </Pressable>
          <View style={styles.changeLine}>
            {hidden || change === 0 ? (
              <ThemedText style={styles.note}>{hidden ? 'Change hidden' : 'No change from last month'}</ThemedText>
            ) : (
              <>
                <ThemedText style={[styles.change, (change ?? 0) < 0 ? styles.down : styles.up]}>{change === null ? 'Rp …' : `${change < 0 ? '▼' : '▲'} ${signed(change)}`}</ThemedText>
                <ThemedText style={styles.note}> compared to last month</ThemedText>
              </>
            )}
          </View>
        </Animated.View>
      </View>

      <View style={styles.chart}>
        <WaveChart values={months.map((m) => m.change ?? 0)} picked={at} muted={hidden} width={width} />
      </View>
      <View style={styles.months}>
        {months.map((m) => {
          const selected = m.key === selectedKey;
          const value = m.change;
          return (
            <Pressable
              key={m.key}
              accessibilityRole="button"
              accessibilityLabel={`Month ${monthName(m.named)}`}
              accessibilityState={{ selected }}
              onPress={() => pick(m.key)}
              style={[styles.pill, selected && styles.pillOn]}
            >
              <ThemedText style={[styles.pillName, !selected && styles.pillIdle]}>
                {MONTHS[Number(m.named.slice(5, 7)) - 1]!.slice(0, 3)}
                {years && (m === months[0] || m.named.endsWith('-01')) ? <ThemedText style={styles.year}> ’{m.named.slice(2, 4)}</ThemedText> : null}
              </ThemedText>
              <ThemedText style={[styles.pillValue, hidden || !value ? styles.pillIdle : value < 0 ? styles.down : styles.up]}>
                {hidden ? '••••' : value === null ? '…' : !value ? '0' : `${value < 0 ? '-' : '+'}${shortNumber(Math.abs(value))}`}
              </ThemedText>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

/** Slides a little and fades when the picked month changes, from the side it came from. */
function useSlide(key: string) {
  const [progress] = useState(() => new Animated.Value(1));
  const [last, setLast] = useState({ key, from: 1 });
  if (last.key !== key) setLast({ key, from: dateOfKey(key) > dateOfKey(last.key) ? 1 : -1 });
  const entered = useRef(key);
  const moved = useRef<ViewInstance>(null);
  // Before the paint, so the new content is never seen in place first.
  useLayoutEffect(() => {
    if (entered.current === key) return;
    entered.current = key;
    // Web: the browser moves it, as picking a month also redraws the page below.
    if (web) {
      (moved.current as unknown as HTMLElement | null)?.animate?.(
        [{ opacity: 0, transform: `translateX(${SLIDE_FAR * last.from}px)` }, { opacity: 1, transform: 'translateX(0)' }],
        { duration: SLIDE_MS, easing: 'cubic-bezier(0.33, 1, 0.68, 1)' },
      );
      return;
    }
    progress.setValue(0);
    Animated.timing(progress, { toValue: 1, duration: SLIDE_MS, easing: Easing.out(Easing.cubic), useNativeDriver: nativeDriver }).start();
  }, [key, last.from, progress]);
  const style = web ? undefined : { opacity: progress, transform: [{ translateX: progress.interpolate({ inputRange: [0, 1], outputRange: [SLIDE_FAR * last.from, 0] }) }] };
  return { ref: moved as never, style };
}

const dateOfKey = (key: string) => {
  const [year, month] = key.split('-');
  return `${year}-${month!.padStart(2, '0')}-01`;
};

function Step({ label, direction, to, onPress }: { label: string; direction: 'left' | 'right'; to?: string; onPress: (key: string) => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !to }}
      disabled={!to}
      hitSlop={8}
      onPress={() => to && onPress(to)}
      style={[styles.step, !to && styles.stepOff]}
    >
      <ChevronIcon direction={direction} size={16} color={palette.brand} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { ...homeCard, borderRadius: radius.hero, paddingBottom: 16 },
  cycle: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 14, paddingHorizontal: 14 },
  month: { fontFamily: fontFamily.headingSemiBold, fontSize: 15, lineHeight: 20, color: palette.textHeading },
  step: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center', borderRadius: radius.full, backgroundColor: colors.latte100 },
  stepOff: { opacity: 0.3 },
  figures: { paddingTop: 12, paddingHorizontal: 22 },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  switch: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  title: { fontFamily: fontFamily.bodySemiBold, fontSize: 12, lineHeight: 18, color: palette.textMuted },
  figureLine: { height: 44, justifyContent: 'center' },
  figure: { fontFamily: fontFamily.headingSemiBold, lineHeight: 44, letterSpacing: -0.4, color: palette.textHeading },
  changeLine: { height: 24, flexDirection: 'row', alignItems: 'center' },
  change: { fontFamily: fontFamily.bodySemiBold, fontSize: 12, lineHeight: 16 },
  note: { fontFamily: fontFamily.body, fontSize: 12, lineHeight: 16, color: palette.textHint },
  up: { color: palette.success },
  down: { color: palette.error },
  chart: { marginTop: 6 },
  months: { flexDirection: 'row', paddingHorizontal: 18 },
  pill: { flex: 1, alignItems: 'center', gap: 1, paddingVertical: 5, borderRadius: 14 },
  pillOn: { backgroundColor: colors.latte100 },
  pillName: { fontFamily: fontFamily.bodySemiBold, fontSize: 13, lineHeight: 18, color: palette.textHeading },
  pillIdle: { color: palette.textHint },
  year: { fontFamily: fontFamily.bodySemiBold, fontSize: 9, color: palette.textHint },
  pillValue: { fontFamily: fontFamily.bodySemiBold, fontSize: 12, lineHeight: 16 },
});
