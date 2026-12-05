import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { floatingRow, fontFamily, palette, radius, spacing } from '@/theme';
import { SwapIcon } from '../icons';
import { ThemedText } from '../themed-text';

/** The small things Home's cards are built from. */

export const homeCard: ViewStyle = { ...floatingRow, borderRadius: radius.card, overflow: 'hidden' };

/** A section's name, with "See all" when there is somewhere to go. */
export function SectionHead({ title, onSeeAll }: { title: string; onSeeAll?: () => void }) {
  return (
    <View style={styles.head}>
      <ThemedText variant="headline" accessibilityRole="header">
        {title}
      </ThemedText>
      {onSeeAll ? (
        <Pressable accessibilityRole="button" accessibilityLabel={`See all ${title}`} onPress={onSeeAll} hitSlop={10}>
          <ThemedText style={styles.all}>See all</ThemedText>
        </Pressable>
      ) : null}
    </View>
  );
}

/** An emoji on its circle; swap arrows when there is none. */
export function Mark({ icon, color, size = 36, style }: { icon?: string | null; color?: string | null; size?: number; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.mark, { width: size, height: size, backgroundColor: color ?? palette.surfacePressed }, style]}>
      {icon ? <ThemedText style={{ fontSize: Math.round(size * 0.47), lineHeight: Math.round(size * 0.66) }}>{icon}</ThemedText> : <SwapIcon color={palette.brand} size={Math.round(size / 2)} />}
    </View>
  );
}

/** A card saying there is nothing, or that something could not be read. */
export function EmptyCard({ title, hint, action }: { title: string; hint?: string; action?: { title: string; onPress: () => void } }) {
  return (
    <View style={[homeCard, styles.empty]}>
      <ThemedText variant="rowTitle" style={styles.centered}>
        {title}
      </ThemedText>
      {hint ? (
        <ThemedText variant="rowDetail" style={styles.centered}>
          {hint}
        </ThemedText>
      ) : null}
      {action ? (
        <Pressable accessibilityRole="button" onPress={action.onPress} style={styles.link}>
          <ThemedText style={styles.all}>{action.title}</ThemedText>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 14, marginBottom: -2 },
  all: { fontFamily: fontFamily.bodySemiBold, fontSize: 12, lineHeight: 16, color: palette.textMuted },
  mark: { alignItems: 'center', justifyContent: 'center', borderRadius: radius.full },
  empty: { alignItems: 'center', gap: 2, paddingVertical: 18, paddingHorizontal: spacing.md },
  centered: { textAlign: 'center' },
  link: { paddingTop: spacing.sm, paddingHorizontal: spacing.md },
});
