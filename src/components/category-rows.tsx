import { type Href } from 'expo-router';
import { useEffect, useRef } from 'react';
import { Platform, Pressable, StyleSheet, View, type ViewInstance } from 'react-native';
import Reanimated from 'react-native-reanimated';

import type { CategoryGroup } from '@/api';
import { reducedMotion } from '@/lib/motion';
import { useRouter } from '@/lib/useRouter';
import { colors, palette, radius, spacing } from '@/theme';
import { GroupIcon } from './group-icon';
import { ChevronIcon, PlusIcon } from './icons';
import { ThemedText } from './themed-text';

const GROUP = 40;
const CHILD = 32;
const ROW = 44;
const LINE = 2;

/**
 * The categories of a group, then a row to add one. With `tree`, lines run from the group's icon above to each.
 * `lit` is the one just saved: it is lit for a moment and brought into view.
 */
export function CategoryRows({ group, color = group.color, tree, lit }: { group: CategoryGroup; color?: string; tree?: boolean; lit?: string | null }) {
  const router = useRouter();
  const rows = [...group.categories, null];
  return (
    <>
      {rows.map((c, i) => (
        <Row
          key={c?.id ?? 'add'}
          lit={!!c && lit === c.id}
          line={!tree && i > 0}
          label={c ? `Edit category ${c.name}` : `Add category to ${group.name}`}
          onPress={() => router.push((c ? `/manage/category-edit?id=${c.id}` : `/manage/category-new?type=${group.type}&group=${group.id}`) as Href)}
        >
          {tree ? (
            // The line from the group's icon: down the rail, then across to this row. The last one stops there.
            <View style={styles.rail}>
              <View style={[styles.down, i === rows.length - 1 && styles.downLast]} />
              <View style={styles.across} />
            </View>
          ) : null}
          {c ? (
            <GroupIcon icon={c.icon} color={color} size={CHILD} />
          ) : (
            <View style={styles.plus}>
              <PlusIcon color={palette.textMuted} size={14} />
            </View>
          )}
          <ThemedText variant="rowTitle" style={[styles.name, !c && styles.add]}>
            {c?.name ?? 'Add category'}
          </ThemedText>
          {c ? <ChevronIcon color={palette.textHint} direction="right" size={16} /> : null}
        </Row>
      ))}
    </>
  );
}

function Row({ lit, line, label, onPress, children }: { lit: boolean; line: boolean; label: string; onPress: () => void; children: React.ReactNode }) {
  const ref = useRef<ViewInstance>(null);
  useEffect(() => {
    if (!lit || Platform.OS !== 'web') return;
    (ref.current as unknown as HTMLElement | null)?.scrollIntoView?.({ block: 'center', behavior: 'smooth' });
  }, [lit]);
  return (
    <Pressable ref={ref} accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => [styles.row, line && styles.divided, line && styles.inset, (pressed || (lit && reducedMotion())) && styles.lit]}>
      {lit && !reducedMotion() ? <Reanimated.View style={[styles.flash, flash]} /> : null}
      {children}
    </Pressable>
  );
}

/** The row just saved lights up, holds, and fades. */
const flash = {
  animationName: { '0%': { opacity: 1 }, '40%': { opacity: 1 }, '100%': { opacity: 0 } },
  animationDuration: '1400ms',
  animationFillMode: 'both',
} as object;

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', minHeight: ROW, gap: spacing.sm, borderRadius: radius.md },
  inset: { minHeight: 52, paddingHorizontal: spacing.md, borderRadius: 0 },
  divided: { borderTopWidth: 1, borderTopColor: palette.surfacePressed },
  lit: { backgroundColor: palette.surfacePressed },
  flash: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, borderRadius: radius.md, backgroundColor: '#E9DCCB', pointerEvents: 'none' },
  name: { flex: 1 },
  add: { color: palette.textMuted },
  plus: { width: CHILD, height: CHILD, alignItems: 'center', justifyContent: 'center', borderRadius: radius.full, borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.latte400 },
  // As wide as the group's icon, so the line drops from its middle.
  rail: { width: GROUP, alignSelf: 'stretch' },
  down: { position: 'absolute', top: 0, bottom: 0, left: (GROUP - LINE) / 2, width: LINE, backgroundColor: palette.borderStrong },
  downLast: { bottom: '50%' },
  across: { position: 'absolute', top: '50%', marginTop: -LINE / 2, left: (GROUP + LINE) / 2, right: -spacing.sm, height: LINE, backgroundColor: palette.borderStrong },
});
