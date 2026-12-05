import { StyleSheet, View } from 'react-native';

import { floatingRow, fontFamily, palette, radius } from '@/theme';
import { ThemedText } from '../themed-text';

export type Total = { label: string; value: string; tone?: 'good' | 'bad' };

/** What a list comes to, a line each, with a warning under them only when there is one. */
export function TotalsCard({ totals, warning }: { totals: Total[]; warning?: string | false }) {
  return (
    <View style={styles.card}>
      {totals.map((t) => (
        <View key={t.label} style={styles.line}>
          <ThemedText variant="caption">{t.label}</ThemedText>
          <ThemedText style={[styles.value, t.tone === 'good' && styles.good, t.tone === 'bad' && styles.bad]} numberOfLines={1} adjustsFontSizeToFit>
            {t.value}
          </ThemedText>
        </View>
      ))}
      {warning ? <ThemedText style={styles.warning}>{warning}</ThemedText> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { ...floatingRow, borderRadius: radius.card, gap: 6, padding: 14 },
  line: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  value: { flexShrink: 1, fontFamily: fontFamily.headingSemiBold, fontSize: 16, lineHeight: 22, color: palette.textHeading, textAlign: 'right', fontVariant: ['tabular-nums'] },
  good: { color: palette.success },
  bad: { color: palette.error },
  warning: { fontFamily: fontFamily.bodySemiBold, fontSize: 11, lineHeight: 16, color: palette.error },
});
