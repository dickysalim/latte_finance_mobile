import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import type { Transaction } from '@/api';
import { longDate } from '@/lib/calendar';
import { breakdown, byDay, byGroup, isMoneyIn, kindOf, totals } from '@/lib/history';
import { formatRupiah } from '@/lib/money';
import { useOpenTransaction } from '@/lib/openTransaction';
import { floatingRow, palette, radius, spacing } from '@/theme';
import { GroupIcon } from './group-icon';
import { ChevronIcon, SwapIcon } from './icons';
import { ThemedText } from './themed-text';

export type HistoryView = 'daily' | 'expense' | 'income';

/** The cycle's transactions: by day, or one side of profit and loss by group and category. All start closed. */
export function HistoryList({ rows, view }: { rows: Transaction[]; view: HistoryView }) {
  const [open, setOpen] = useState<ReadonlySet<string>>(new Set());
  const toggle = (key: string) =>
    setOpen((before) => {
      const next = new Set(before);
      if (!next.delete(key)) next.add(key);
      return next;
    });
  const section = (key: string, level: number, label: string, head: ReactNode, body: () => ReactNode) => (
    <View key={key}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ expanded: open.has(key) }}
        aria-expanded={open.has(key)}
        onPress={() => toggle(key)}
        style={[styles.head, { paddingLeft: spacing.md + level * spacing.md }, level > 0 && styles.sub]}
      >
        <ChevronIcon direction={open.has(key) ? 'down' : 'right'} size={16} color={palette.textHint} />
        {head}
      </Pressable>
      {open.has(key) ? body() : null}
    </View>
  );

  if (view === 'daily') {
    return byDay(rows).map((day) => {
      const sum = totals(day.rows);
      return (
        <View key={day.key} style={styles.card}>
          {section(
            day.key,
            0,
            longDate(day.key),
            <Head title={longDate(day.key)} count={day.rows.length}>
              {sum.income ? <ThemedText variant="caption" style={styles.in}>+{formatRupiah(sum.income)}</ThemedText> : null}
              {sum.expense ? <ThemedText variant="caption" style={styles.out}>-{formatRupiah(sum.expense)}</ThemedText> : null}
            </Head>,
            () =>
              byGroup(day.rows).map((g) => {
                const part = totals(g.rows);
                return section(
                  `${day.key}:${g.key}`,
                  1,
                  `${g.name}, ${longDate(day.key)}`,
                  <Head title={`${g.icon ? `${g.icon} ` : ''}${g.name}`} count={g.rows.length}>
                    {part.income ? <ThemedText variant="caption" style={styles.in}>+{formatRupiah(part.income)}</ThemedText> : null}
                    {part.expense ? <ThemedText variant="caption" style={styles.out}>-{formatRupiah(part.expense)}</ThemedText> : null}
                  </Head>,
                  () => g.rows.map((t) => <Row key={t.id} item={t} />),
                );
              }),
          )}
        </View>
      );
    });
  }

  const groups = breakdown(rows, view);
  if (!groups.length) return <ThemedText variant="caption" style={styles.none}>{view === 'expense' ? 'No expenses to show.' : 'No income to show.'}</ThemedText>;
  const money = (g: { share: number; total: number }) => (
    <>
      <ThemedText variant="caption">{g.share.toFixed(1)}%</ThemedText>
      <ThemedText variant="caption" style={view === 'income' ? styles.in : styles.out}>{formatRupiah(g.total)}</ThemedText>
    </>
  );
  return groups.map((g) => (
    <View key={g.key} style={styles.card}>
      {section(
        `${view}:${g.key}`,
        0,
        g.name,
        <Head title={`${g.icon ? `${g.icon} ` : ''}${g.name}`} count={g.rows.length}>
          {money(g)}
        </Head>,
        () =>
          g.categories.map((c) =>
            section(
              `${view}:${g.key}:${c.key}`,
              1,
              `${c.name}, category`,
              <Head title={c.name} count={c.rows.length}>
                {money(c)}
              </Head>,
              () => c.rows.map((t) => <Row key={t.id} item={t} dated />),
            ),
          ),
      )}
    </View>
  ));
}

function Head({ title, count, children }: { title: string; count: number; children: ReactNode }) {
  return (
    <View style={styles.headBody}>
      <View style={styles.title}>
        <ThemedText variant="bodyStrong" numberOfLines={1} style={styles.shrink}>
          {title}
        </ThemedText>
        <ThemedText variant="caption">{count}</ThemedText>
      </View>
      <View style={styles.sums}>{children}</View>
    </View>
  );
}

function Row({ item, dated }: { item: Transaction; dated?: boolean }) {
  const open = useOpenTransaction();
  const transfer = kindOf(item) === 'transfer';
  const incoming = isMoneyIn(item);
  const where = transfer ? `${item.account_name} to ${item.other_account_name}` : [item.category_name, item.account_name].filter(Boolean).join(' · ');
  const notes = [dated ? longDate(item.date) : '', item.installment_term ? `${item.installment_term} months` : '', item.exclude_from_pnl ? 'Hidden from calculations' : ''].filter(Boolean).join(' · ');
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`Open ${item.name}`} onPress={() => open(item)} style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
      {item.category_icon && item.group_color ? (
        <GroupIcon icon={item.category_icon} color={item.group_color} size={36} />
      ) : (
        <View style={styles.plain}>
          <SwapIcon color={palette.brand} />
        </View>
      )}
      <View style={styles.text}>
        <ThemedText variant="bodyStrong" numberOfLines={1}>
          {item.flagged ? '🚩 ' : ''}
          {item.name}
        </ThemedText>
        <ThemedText variant="caption" numberOfLines={1}>
          {where}
        </ThemedText>
        {item.description ? (
          <ThemedText variant="caption" numberOfLines={1}>
            {item.description}
          </ThemedText>
        ) : null}
        {notes ? <ThemedText variant="caption">{notes}</ThemedText> : null}
      </View>
      <ThemedText variant="bodyStrong" style={transfer ? undefined : incoming ? styles.in : styles.out}>
        {transfer ? '' : incoming ? '+' : '-'}
        {formatRupiah(item.amount)}
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { ...floatingRow, overflow: 'hidden' },
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: 52, paddingRight: spacing.md, paddingVertical: spacing.sm },
  sub: { borderTopWidth: 1, borderTopColor: palette.appBorder },
  headBody: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  title: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  shrink: { flexShrink: 1 },
  sums: { alignItems: 'flex-end' },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.md, borderTopWidth: 1, borderTopColor: palette.appBorder },
  plain: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center', borderRadius: radius.full, backgroundColor: palette.brandTint },
  text: { flex: 1 },
  in: { color: palette.success },
  out: { color: palette.error },
  pressed: { opacity: 0.8 },
  none: { textAlign: 'center', paddingVertical: spacing.lg },
});
