import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import type { AccountIconKey } from '@/lib/accountIcons';
import { colors, floatingRow, palette, radius, spacing } from '@/theme';
import { ChevronIcon, SwapIcon } from '../icons';
import { Enter } from '../motion';
import { ThemedText } from '../themed-text';
import { AccountMark } from './pickers';

export type End = {
  name?: string;
  icon?: AccountIconKey;
  /** Under the name: what the account has to spend, in its colour. */
  figure?: { text: string; color?: string };
  error?: string;
  changed?: boolean;
  /** Left out when this end cannot be changed. */
  onPress?: () => void;
};

/** The two ends of a transfer on one card, with a round button that turns them around. */
export function AccountRoute({ from, to, onSwap }: { from: End; to: End; onSwap?: () => void }) {
  const [swaps, setSwaps] = useState(0);
  return (
    <View style={styles.card}>
      <Enter on={swaps} from={{ y: 70 }} ms={300}>
        <Side label="From Account" {...from} />
      </Enter>
      <View style={styles.cut}>
        {onSwap ? (
          <Pressable accessibilityRole="button" accessibilityLabel="Swap accounts" onPress={() => {
            setSwaps(swaps + 1);
            onSwap();
          }} hitSlop={8} style={styles.swap}>
            <Enter on={swaps} from={{ turn: -180, fade: false }} ms={300}>
              <View style={styles.turned}>
                <SwapIcon color={palette.brand} size={20} />
              </View>
            </Enter>
          </Pressable>
        ) : null}
      </View>
      <Enter on={swaps} from={{ y: -70 }} ms={300}>
        <Side label="To Account" {...to} />
      </Enter>
    </View>
  );
}

function Side({ label, name, icon, figure, error, changed, onPress }: End & { label: string }) {
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={onPress ? label : undefined}
      accessibilityValue={onPress ? { text: name ?? 'Choose account' } : undefined}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => [styles.side, !!error && styles.bad, pressed && styles.pressed]}
    >
      {changed ? <View testID="changed" style={styles.mark} /> : null}
      <AccountMark icon={name ? (icon ?? 'wallet') : undefined} />
      <View style={styles.words}>
        <ThemedText variant="caption">{label}</ThemedText>
        <ThemedText style={[styles.name, !name && styles.empty, !onPress && styles.fixed]}>{name ?? 'Choose account'}</ThemedText>
        {error ? (
          <ThemedText style={[styles.figure, styles.problem]} accessibilityRole="alert">
            {error}
          </ThemedText>
        ) : !onPress ? (
          <ThemedText variant="caption">Cannot be changed here</ThemedText>
        ) : figure ? (
          <ThemedText style={[styles.figure, !!figure.color && { color: figure.color }]}>{figure.text}</ThemedText>
        ) : null}
      </View>
      {onPress ? <ChevronIcon color={palette.textHint} direction="right" size={16} /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { ...floatingRow, paddingVertical: 4 },
  side: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 76, paddingHorizontal: spacing.md, paddingVertical: 12 },
  bad: { backgroundColor: palette.errorSurface },
  pressed: { backgroundColor: palette.surfacePressed },
  mark: { position: 'absolute', left: 0, top: 8, bottom: 8, width: 4, borderTopRightRadius: 4, borderBottomRightRadius: 4, backgroundColor: palette.brand },
  words: { flex: 1, minWidth: 0, gap: 1 },
  name: { fontSize: 13, lineHeight: 17, color: palette.textHeading },
  empty: { color: palette.textPlaceholder },
  fixed: { color: palette.textMuted },
  figure: { fontSize: 13, lineHeight: 18, color: palette.textMuted, fontVariant: ['tabular-nums'] },
  problem: { fontSize: 12, color: palette.error },
  cut: { height: 1, marginLeft: 68, marginRight: spacing.md, backgroundColor: palette.border, zIndex: 1 },
  swap: { position: 'absolute', right: 36, top: -20, width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: radius.full, borderWidth: 1, borderColor: colors.latte300, backgroundColor: palette.surface, boxShadow: '0 2px 6px rgba(55, 31, 26, 0.12)' },
  turned: { transform: [{ rotate: '90deg' }] },
});
