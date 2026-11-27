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
  /** The line at the bottom, such as "Due 5 December". */
  status: string;
  /** The small button beside the status, such as "Pay". */
  action?: { title: string; label: string; onPress: () => void };
  editLabel: string;
  onEdit: () => void;
  /** Keeps the first row for the name and caption, so a long name fits. The amount moves down beside the button. */
  amountBelow?: boolean;
  /** A small flag at the top that says what kind of thing this is. */
  flag?: { label: string; tone: 'expense' | 'income' };
};

/** One planned thing in a list. Tapping it opens it for changes. */
export function PlanCard({ icon, title, caption, amount, ratio, over, status, action, editLabel, onEdit, amountBelow, flag }: Props) {
  return (
    <View style={styles.card}>
      {/* The button below is a sibling, not a child: a button inside a button does not work on the web. */}
      <Pressable accessibilityRole="button" accessibilityLabel={editLabel} onPress={onEdit} style={({ pressed }) => [styles.body, pressed && styles.pressed]}>
        {flag ? (
          <View style={[styles.flag, flag.tone === 'income' ? styles.flagIncome : styles.flagExpense]}>
            <ThemedText variant="caption" style={flag.tone === 'income' ? styles.incomeText : styles.overText}>
              {flag.label}
            </ThemedText>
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
        {ratio === undefined ? null : <ProgressBar ratio={ratio} over={over} />}
      </Pressable>
      <View style={[styles.footer, amountBelow && styles.apart]}>
        <View style={styles.name}>
          {amountBelow ? <ThemedText variant="bodyStrong">{amount}</ThemedText> : null}
          <ThemedText variant="caption" style={over && styles.overText}>
            {status}
          </ThemedText>
        </View>
        {action ? (
          <Button title={action.title} accessibilityLabel={action.label} variant="secondary" small onPress={action.onPress} style={styles.action} />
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
  action: { minWidth: 88 },
  overText: { color: palette.error },
  flag: { alignSelf: 'flex-start', paddingHorizontal: spacing.sm, borderRadius: radius.full },
  flagExpense: { backgroundColor: palette.errorSurface },
  flagIncome: { backgroundColor: palette.successSurface },
  incomeText: { color: palette.success },
});
