import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { floatingRow, palette, radius, spacing } from '@/theme';
import { Button } from './button';
import { ProgressBar } from './progress-bar';
import { ThemedText } from './themed-text';

type Props = {
  icon: ReactNode;
  title: string;
  caption: string;
  amount: string;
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
};

/** One planned thing in a list. Tapping it opens it for changes. */
export function PlanCard({ icon, title, caption, amount, ratio, over, summary, progress, status, action, editLabel, onEdit, amountBelow, flags, narrowAction, late, smallSummary, mark }: Props) {
  return (
    <View style={[styles.card, late && styles.late]}>
      {/* The button below is a sibling, not a child: a button inside a button does not work on the web. */}
      <Pressable accessibilityRole="button" accessibilityLabel={editLabel} onPress={onEdit} style={({ pressed }) => [styles.body, pressed && styles.pressed]}>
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
            <ThemedText variant="caption" numberOfLines={2}>
              {caption}
            </ThemedText>
          </View>
          {amountBelow ? null : <ThemedText variant="bodyStrong">{amount}</ThemedText>}
        </View>
        {summary ? (
          <ThemedText variant={smallSummary ? 'caption' : 'body'} style={styles.summary}>
            {summary}
          </ThemedText>
        ) : null}
        {ratio === undefined ? null : <ProgressBar ratio={ratio} over={over} mark={mark} />}
        {progress ? (
          <View style={styles.ends}>
            <ThemedText variant="caption">{progress.left}</ThemedText>
            <ThemedText variant="caption">{progress.right}</ThemedText>
          </View>
        ) : null}
      </Pressable>
      <View style={[styles.footer, amountBelow && styles.apart]}>
        <View style={styles.name}>
          {amountBelow ? <ThemedText variant="bodyStrong">{amount}</ThemedText> : null}
          <ThemedText variant="caption" style={(over || late) && styles.overText}>
            {status}
          </ThemedText>
        </View>
        {action ? (
          <Button title={action.title} accessibilityLabel={action.label} variant="secondary" small onPress={action.onPress} style={narrowAction ? styles.narrow : styles.action} />
        ) : null}
      </View>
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
  ends: { flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap', columnGap: spacing.sm },
  action: { minWidth: 88 },
  narrow: { minWidth: 64 },
  overText: { color: palette.error },
  flags: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  flag: { paddingHorizontal: spacing.sm, borderRadius: radius.full },
  // The padding gives up the border's width, so a late card is the same size as the others.
  late: { borderWidth: 1, borderColor: palette.error, padding: spacing.md - 1 },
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
