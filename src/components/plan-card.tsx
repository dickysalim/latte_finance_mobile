import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { floatingRow, palette, radius, spacing } from '@/theme';
import { Button } from './button';
import { ProgressBar } from './progress-bar';
import { ThemedText } from './themed-text';

type Props = {
  icon: ReactNode;
  title: string;
  /** Under the name. */
  caption?: string;
  /** The caption in the regular font at a small size, reddened when over. */
  regularCaption?: boolean;
  /** For a card with no button: more room above the bar, less at the bottom. */
  compact?: boolean;
  amount?: string;
  /** 0 to 1; left out when there is nothing to fill. */
  ratio?: number;
  over?: boolean;
  /** A line above the bar. */
  summary?: string;
  /** The summary in the small style of the caption. */
  smallSummary?: boolean;
  /** 0 to 1: a line across the bar. */
  mark?: number;
  /** The line under the bar: one part at each end. */
  progress?: { left: string; right: string };
  /** The line at the bottom, such as "Due 5 December". */
  status: string;
  /** The small button beside the status, such as "Pay". */
  action?: { title: string; label: string; onPress: () => void };
  editLabel: string;
  onEdit: () => void;
  /** Keeps the first row for the name and caption, so a long name fits. The amount moves down beside the button. */
  amountBelow?: boolean;
  /** Small flags at the top that say what kind of thing this is. */
  flags?: { label: string; tone: 'expense' | 'income' | 'auto' }[];
  /** A slimmer button, so a long status stays on one line beside it. */
  narrowAction?: boolean;
  /** Outlines the card and reddens the status: something here is late. */
  late?: boolean;
  /** Nothing left to do: greys the card, outlines it in green and stamps it. */
  settled?: boolean;
};

/** One planned thing in a list. Tapping it opens it for changes. */
export function PlanCard({ icon, title, caption, amount, ratio, over, summary, progress, status, action, editLabel, onEdit, amountBelow, flags, narrowAction, late, smallSummary, regularCaption, compact, mark, settled }: Props) {
  return (
    <View style={[styles.card, compact && styles.compactCard, late && styles.late, settled && styles.settled]}>
      {/* The button below is a sibling, not a child: a button inside a button does not work on the web. */}
      <Pressable accessibilityRole="button" accessibilityLabel={editLabel} onPress={onEdit} style={({ pressed }) => [styles.body, settled && styles.faded, pressed && styles.pressed]}>
        {flags ? (
          <View style={styles.flags}>
            {flags.map((f) => (
              <View key={f.label} style={[styles.flag, flagStyles[f.tone]]}>
                <ThemedText variant="caption" style={flagText[f.tone]}>
                  {f.label}
                </ThemedText>
              </View>
            ))}
          </View>
        ) : null}
        <View style={styles.row}>
          {icon}
          <View style={styles.name}>
            <ThemedText variant="bodyStrong" numberOfLines={amountBelow ? 2 : 1}>
              {title}
            </ThemedText>
            {caption ? (
              <ThemedText variant={regularCaption ? 'body' : 'caption'} style={regularCaption && [styles.regularCaption, over && styles.overText]} numberOfLines={2}>
                {caption}
              </ThemedText>
            ) : null}
          </View>
          {amountBelow || !amount ? null : <ThemedText variant="bodyStrong">{amount}</ThemedText>}
        </View>
        {summary ? (
          <ThemedText variant={smallSummary ? 'caption' : 'body'} style={styles.summary}>
            {summary}
          </ThemedText>
        ) : null}
        {ratio === undefined ? null : (
          <View style={compact && styles.barRoom}>
            <ProgressBar ratio={ratio} over={over} mark={mark} />
          </View>
        )}
        {progress ? (
          <View style={styles.ends}>
            <ThemedText variant="caption">{progress.left}</ThemedText>
            <ThemedText variant="caption">{progress.right}</ThemedText>
          </View>
        ) : null}
      </Pressable>
      <View style={[styles.footer, amountBelow && styles.apart, compact && styles.compactFooter, settled && styles.faded]}>
        <View style={styles.name}>
          {amountBelow && amount ? <ThemedText variant="bodyStrong">{amount}</ThemedText> : null}
          <ThemedText variant="caption" style={late && styles.overText}>
            {status}
          </ThemedText>
        </View>
        {action ? (
          <Button title={action.title} accessibilityLabel={action.label} variant="secondary" small onPress={action.onPress} style={narrowAction ? styles.narrow : styles.action} />
        ) : null}
      </View>
      {/* Laid over the card, so stamping it moves nothing. */}
      {settled ? (
        <View style={styles.stamp}>
          <ThemedText variant="bodyStrong" style={styles.stampText}>
            SETTLED
          </ThemedText>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { ...floatingRow, padding: spacing.md, gap: spacing.sm },
  body: { gap: spacing.sm },
  pressed: { opacity: 0.8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  name: { flex: 1 },
  // The height of the button, whether or not there is one, so cards do not change size when something is paid.
  footer: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: 40 },
  apart: { marginTop: spacing.sm },
  summary: { marginTop: spacing.sm },
  regularCaption: { fontSize: 14, lineHeight: 20 },
  barRoom: { marginTop: spacing.xs },
  compactCard: { paddingBottom: spacing.sm + spacing.xs },
  compactFooter: { minHeight: 0, marginTop: spacing.xs },
  ends: { flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap', columnGap: spacing.sm },
  action: { minWidth: 88 },
  narrow: { minWidth: 64 },
  overText: { color: palette.error },
  flags: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  flag: { paddingHorizontal: spacing.sm, borderRadius: radius.full },
  // The padding gives up the border's width, so a late card is the same size as the others.
  late: { borderWidth: 1, borderColor: palette.error, padding: spacing.md - 1 },
  settled: { borderWidth: 1, borderColor: palette.success, padding: spacing.md - 1, backgroundColor: palette.successSurface },
  faded: { opacity: 0.45 },
  stamp: {
    position: 'absolute',
    right: spacing.md,
    bottom: spacing.md,
    paddingHorizontal: spacing.sm,
    borderWidth: 2,
    borderRadius: radius.md,
    borderColor: palette.success,
    transform: [{ rotate: '-8deg' }],
    pointerEvents: 'none',
  },
  stampText: { color: palette.success, letterSpacing: 1.5 },
});

const flagStyles = StyleSheet.create({
  expense: { backgroundColor: palette.errorSurface },
  income: { backgroundColor: palette.successSurface },
  auto: { backgroundColor: palette.warningSurface },
});

const flagText = StyleSheet.create({
  expense: { color: palette.error },
  income: { color: palette.success },
  auto: { color: palette.warning },
});
