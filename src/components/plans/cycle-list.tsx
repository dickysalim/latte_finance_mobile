import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type { Transaction } from '@/api';
import { lightFeel } from '@/lib/haptics';
import { breakdown } from '@/lib/history';
import { wholeRupiah } from '@/lib/money';
import { colors, fontFamily, palette } from '@/theme';
import { Collapse } from '../collapse';
import { homeCard, Mark } from '../home/pieces';
import { PanelRow } from '../home/transactions-panel';
import { ChevronIcon } from '../icons';
import { SkeletonRows } from '../state-card';
import { Press, Turn } from '../motion';
import { Reveal } from '../home/reveal';
import { ThemedText } from '../themed-text';

/** What a budget counted in one cycle, in one card: a category budget's rows at once, a group budget's by category. */
export function CycleList({ rows, grouped }: { rows: Transaction[]; grouped: boolean }) {
  const [opened, setOpened] = useState<ReadonlySet<string>>(new Set());
  const toggle = (key: string) => {
    lightFeel();
    setOpened((before) => {
      const next = new Set(before);
      if (!next.delete(key)) next.add(key);
      return next;
    });
  };
  if (!grouped) {
    return (
      <View style={homeCard}>
        {rows.map((t, i) => (
          <PanelRow key={t.id} item={t} dated style={[styles.plain, i === 0 && styles.first]} />
        ))}
      </View>
    );
  }
  return (
    <View style={homeCard}>
      {breakdown(rows, 'expense')
        .flatMap((g) => g.categories)
        .map((c, i) => {
          const open = opened.has(c.key);
          return (
            <View key={c.key} style={i > 0 && styles.divided}>
              <Press
                feel="row"
                accessibilityRole="button"
                accessibilityLabel={`${c.name}, category`}
                accessibilityState={{ expanded: open }}
                aria-expanded={open}
                onPress={() => toggle(c.key)}
                style={({ pressed }) => [styles.head, pressed && styles.pressed]}
              >
                <Mark icon={c.icon} color={c.color} size={32} />
                <View style={styles.grow}>
                  <ThemedText style={styles.title}>{c.name}</ThemedText>
                  <ThemedText variant="rowDetail">{c.rows.length === 1 ? '1 transaction' : `${c.rows.length} transactions`}</ThemedText>
                </View>
                <View style={styles.right}>
                  <ThemedText style={styles.sum} numberOfLines={1}>{`-${wholeRupiah(c.total)}`}</ThemedText>
                  <ThemedText variant="rowDetail">{c.share.toFixed(1)}%</ThemedText>
                </View>
                <Turn open={open} ms={200}>
                  <ChevronIcon direction="down" size={18} color={palette.textHint} />
                </Turn>
              </Press>
              <Collapse open={open}>{() =>
                c.rows.map((t, n) => (
                  <Reveal key={t.id} index={n}>
                    <PanelRow item={t} dated style={styles.opened} />
                  </Reveal>
                ))
              }</Collapse>
            </View>
          );
        })}
    </View>
  );
}

/** Where the budget card, the dates and four rows will be. */
export function CycleSkeleton() {
  return (
    <>
      <View style={[homeCard, styles.waitingCard]} />
      <View style={styles.waitingDates}>
        <View style={styles.waitingLine} />
      </View>
      <SkeletonRows count={4} height={89} />
    </>
  );
}

const styles = StyleSheet.create({
  divided: { borderTopWidth: 1, borderTopColor: colors.latte100 },
  head: { minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8, paddingHorizontal: 14 },
  pressed: { backgroundColor: colors.latte100 },
  grow: { flex: 1, minWidth: 0 },
  title: { fontFamily: fontFamily.bodySemiBold, fontSize: 13, lineHeight: 18, color: palette.textHeading },
  right: { alignItems: 'flex-end' },
  sum: { fontFamily: fontFamily.headingSemiBold, fontSize: 12.5, lineHeight: 18, color: palette.error, fontVariant: ['tabular-nums'] },
  plain: { paddingVertical: 10, backgroundColor: palette.surface },
  first: { borderTopWidth: 0 },
  opened: { paddingVertical: 10, paddingLeft: 24, backgroundColor: colors.latte50 },
  waitingCard: { height: 170 },
  waitingDates: { height: 16, alignItems: 'center', justifyContent: 'center' },
  waitingLine: { width: 150, height: 9, borderRadius: 999, backgroundColor: palette.surfacePressed },
});
