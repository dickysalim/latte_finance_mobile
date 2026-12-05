import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { MONTHS } from '@/lib/calendar';
import { lightFeel, selectionFeel } from '@/lib/haptics';
import { formatRupiah, LONG_FIGURE, shortNumber, wholeRupiah } from '@/lib/money';
import { colors, fontFamily, palette, radius } from '@/theme';
import { ChevronIcon, EyeIcon, SwapIcon } from '../icons';
import { Enter, Glide, Swap } from '../motion';
import { ThemedText } from '../themed-text';
import { FLIP_MS, FlipFigure } from './flip-figure';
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
  // Taps on the figure: each flips it between short and whole.
  const [flips, setFlips] = useState(0);
  // After a switch the wave holds still until the figure has flipped: drawing both at once drops the flip's frames.
  const [wave, setWave] = useState({ title, month: selectedKey, wait: 0 });
  if (wave.title !== title || wave.month !== selectedKey) setWave({ title, month: selectedKey, wait: wave.title === title ? 0 : FLIP_MS });
  // A later month comes from the right, an earlier one from the left.
  const keys = months.map((m) => m.key);
  const [moved, setMoved] = useState({ key: selectedKey, side: 1 as 1 | -1, places: 0, keys });
  if (moved.key !== selectedKey || moved.keys[0] !== keys[0]) {
    const side = dateOfKey(selectedKey) < dateOfKey(moved.key) ? -1 : 1;
    // How many places the strip itself moved along: forward is positive.
    const places = Math.max(0, moved.keys.indexOf(keys[0] ?? '')) - Math.max(0, keys.indexOf(moved.keys[0] ?? ''));
    setMoved({ key: selectedKey, side, places, keys });
  }
  const [strip, setStrip] = useState(0);
  const each = Math.max(0, (strip - 36) / Math.max(1, months.length));
  const pick = (key: string) => {
    if (key === selectedKey) return;
    selectionFeel();
    onSelect(key);
  };

  return (
    <View style={styles.card} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      <View style={styles.cycle}>
        <Step label="Previous month" direction="left" to={previous} onPress={pick} />
        <Swap id={selectedKey} side={moved.side} far={14} out={130} in={220} delay={60}>
          <ThemedText style={styles.month}>{months[at] ? monthName(months[at].named) : ' '}</ThemedText>
        </Swap>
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
            <Enter on={title} from={{ turn: -180, fade: false }} ms={200}>
              <SwapIcon color={palette.textMuted} size={16} />
            </Enter>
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
        <Enter on={String(hidden)} from={{ y: 3 }} ms={180}>
        <Swap id={selectedKey} side={moved.side} far={28} out={130} in={220} delay={60}>
          <Pressable
            disabled={!long}
            // Always a button, if only a disabled one: on web a changing role swaps the element, and the figure inside is drawn anew without its flip.
            accessibilityRole="button"
            accessibilityLabel={hidden ? 'Balance hidden' : long ? `${formatRupiah(Math.trunc(amount!))}, tap to ${shownFull ? 'shorten' : 'see in full'}` : undefined}
            onPress={() => {
              setFlips(flips + 1);
              setFull(shownFull ? '' : `${title}${selectedKey}`);
            }}
            style={styles.figureLine}
          >
            <FlipFigure text={figure} size={size} turn={`${title}:${flips}`} style={[styles.figure, !hidden && (amount ?? 0) < 0 && styles.down]} />
          </Pressable>
          <Swap id={title} side={0} out={150} in={200} delay={50}>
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
          </Swap>
        </Swap>
        </Enter>
      </View>

      <View style={styles.chart}>
        <WaveChart values={months.map((m) => m.change ?? 0)} picked={at} muted={hidden} width={width} wait={wave.wait} />
      </View>
      <Enter on={String(hidden)} from={{ y: 3 }} ms={180}>
      <Enter on={moved.keys[0]} from={{ x: moved.places * each, fade: false }} ms={200}>
      <View style={styles.months} onLayout={(e) => setStrip(e.nativeEvent.layout.width)}>
        {each ? <Glide x={at * each} ms={140} style={[styles.pillGlide, { width: each }]} /> : null}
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
              style={[styles.pill, !each && selected && styles.pillOn]}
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
      </Enter>
      </Enter>
    </View>
  );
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
  pillGlide: { position: 'absolute', left: 18, top: 0, bottom: 0, borderRadius: 14, backgroundColor: colors.latte100 },
  pillOn: { backgroundColor: colors.latte100 },
  pillName: { fontFamily: fontFamily.bodySemiBold, fontSize: 13, lineHeight: 18, color: palette.textHeading },
  pillIdle: { color: palette.textHint },
  year: { fontFamily: fontFamily.bodySemiBold, fontSize: 9, color: palette.textHint },
  pillValue: { fontFamily: fontFamily.bodySemiBold, fontSize: 12, lineHeight: 16 },
});
