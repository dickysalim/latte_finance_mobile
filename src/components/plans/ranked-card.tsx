import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Reanimated from 'react-native-reanimated';

import { transition } from '@/lib/motion';
import { colors, floatingRow, fontFamily, palette, radius } from '@/theme';
import { Button } from '../button';
import { ThemedText } from '../themed-text';
import { GrowingBar } from './growing-bar';
import { Stamp } from './stamp';

const PILLS = { bad: [palette.error, palette.errorSurface], warn: [palette.warning, palette.warningSurface], good: [palette.success, palette.successSurface], grey: [palette.textHint, palette.surfacePressed] } as const;

export function Pill({ label, tone }: { label: string; tone: keyof typeof PILLS }) {
  const [ink, surface] = PILLS[tone];
  return (
    <View style={[styles.pill, { backgroundColor: surface }]}>
      <ThemedText style={[styles.pillText, { color: ink }]}>{label}</ThemedText>
    </View>
  );
}

export type RankedProps = {
  icon: ReactNode;
  title: string;
  caption: string;
  pill?: { label: string; tone: keyof typeof PILLS };
  /** "Paid Rp 63M" and the quieter "of Rp 162M". */
  paid: string;
  of?: string;
  /** 0 to 1. */
  ratio: number;
  barColor?: string;
  mark?: number;
  /** Under the bar, one part at each end. */
  ends?: [string, string];
  amount: string;
  amountBad?: boolean;
  status: string;
  statusBad?: boolean;
  action?: { title: string; label: string; onPress: () => void };
  /** In place of the button. */
  stamp?: { label: string; tone?: 'good' | 'bad' | 'grey'; landing?: boolean; delay?: number };
  /** `settled` is green, `gone` is grey; both fade what is on them. `late` has a red edge. */
  look?: 'late' | 'settled' | 'faded' | 'gone';
  openLabel?: string;
  onPress?: () => void;
};

/** One thing being paid off: who it is, then how far along, then what to pay. Tapping it opens its page. */
export function RankedCard({ icon, title, caption, pill, paid, of, ratio, barColor, mark, ends, amount, amountBad, status, statusBad, action, stamp, look, openLabel, onPress }: RankedProps) {
  const faded = look === 'settled' || look === 'gone' || look === 'faded';
  // As the stamp lands the card turns and what is on it fades; a card drawn already settled does not move.
  const after = stamp?.delay ? stamp.delay + 50 : 220;
  const turning = stamp?.landing ? transition(['backgroundColor', 'borderColor'], 300, 'quiet', after) : null;
  const dimming = stamp?.landing ? transition(['opacity'], 300, 'quiet', after) : null;
  return (
    <Reanimated.View style={[styles.card, turning, look === 'late' && styles.late, look === 'settled' && styles.settled, look === 'gone' && styles.gone]}>
      <View style={styles.clip}>
        {/* The button below is a sibling, not a child: a button inside a button does not work on the web. */}
        <Pressable accessibilityRole={onPress ? 'button' : undefined} accessibilityLabel={openLabel} disabled={!onPress} onPress={onPress} style={({ pressed }) => pressed && styles.pressed}>
          <Reanimated.View style={[styles.body, dimming, faded && styles.faded]}>
          <View style={styles.row}>
            {icon}
            <View style={styles.grow}>
              <ThemedText variant="rowTitle">{title}</ThemedText>
              <ThemedText style={styles.small}>{caption}</ThemedText>
            </View>
            {pill ? <Pill {...pill} /> : null}
          </View>
          <View style={styles.between}>
            <ThemedText style={styles.paid}>
              {paid}
              {of ? <ThemedText style={styles.small}> {of}</ThemedText> : null}
            </ThemedText>
            <ThemedText style={styles.small}>{`${Math.floor(Math.max(0, ratio) * 100)}%`}</ThemedText>
          </View>
          <GrowingBar ratio={ratio} color={barColor} mark={mark} />
          {ends ? (
            <View style={styles.between}>
              <ThemedText style={styles.small}>{ends[0]}</ThemedText>
              <ThemedText style={styles.small}>{ends[1]}</ThemedText>
            </View>
          ) : null}
          </Reanimated.View>
        </Pressable>
        <View style={styles.foot}>
          <Reanimated.View style={[styles.grow, dimming, faded && styles.faded]}>
            <ThemedText style={[styles.amount, amountBad && styles.bad]}>{amount}</ThemedText>
            <ThemedText style={[styles.small, statusBad && styles.bad]}>{status}</ThemedText>
          </Reanimated.View>
          {stamp ? <Stamp {...stamp} /> : action ? <Button title={action.title} accessibilityLabel={action.label} variant="secondary" compact onPress={action.onPress} style={styles.action} /> : null}
        </View>
      </View>
    </Reanimated.View>
  );
}

const styles = StyleSheet.create({
  // The edge is there in every state, so a card never changes size.
  card: { ...floatingRow, borderRadius: radius.card, borderWidth: 1, borderColor: 'transparent' },
  clip: { borderRadius: radius.card, overflow: 'hidden' },
  late: { borderColor: palette.error },
  settled: { borderColor: palette.success, backgroundColor: palette.successSurface },
  gone: { backgroundColor: colors.passed },
  body: { gap: 8, padding: 14 },
  pressed: { opacity: 0.7 },
  faded: { opacity: 0.5 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 2 },
  grow: { flex: 1, minWidth: 0 },
  between: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', columnGap: 8 },
  small: { fontSize: 11, lineHeight: 15, color: palette.textHint },
  bad: { color: palette.error },
  paid: { fontSize: 13, lineHeight: 18, color: palette.textHeading, fontVariant: ['tabular-nums'] },
  foot: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 58, paddingHorizontal: 14, paddingVertical: 10, borderTopWidth: 1, borderTopColor: palette.surfacePressed },
  amount: { fontSize: 14, lineHeight: 20, color: palette.textHeading, fontVariant: ['tabular-nums'] },
  action: { minWidth: 80, minHeight: 34, paddingHorizontal: 14, borderRadius: radius.full },
  pill: { alignSelf: 'flex-start', paddingHorizontal: 8, borderRadius: radius.full },
  pillText: { fontFamily: fontFamily.bodySemiBold, fontSize: 10, lineHeight: 16 },
});
