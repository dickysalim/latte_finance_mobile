import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import type { Transaction } from '@/api';
import { longDate } from '@/lib/calendar';
import { breakdown, byDay, byGroup, isMoneyIn, kindOf, pnlSide, totals } from '@/lib/history';
import { formatRupiah } from '@/lib/money';
import { useOpenTransaction } from '@/lib/openTransaction';
import { floatingRow, palette, radius, spacing } from '@/theme';
import { Collapse, TurningChevron } from './collapse';
import { GroupIcon } from './group-icon';
import { SwapIcon } from './icons';
import { ThemedText } from './themed-text';

export type HistoryView = 'daily' | 'expense' | 'income';

/** Accordions, all closed at first. */
function useSections() {
  const [open, setOpen] = useState<ReadonlySet<string>>(new Set());
  const toggle = (key: string) =>
    setOpen((before) => {
      const next = new Set(before);
      if (!next.delete(key)) next.add(key);
      return next;
    });
  return function section(key: string, level: number, label: string, head: ReactNode, body: () => ReactNode) {
    return (
      <View key={key}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={label}
          accessibilityState={{ expanded: open.has(key) }}
          aria-expanded={open.has(key)}
          onPress={() => toggle(key)}
          style={({ pressed }) => [styles.head, { paddingLeft: spacing.md + level * spacing.sm }, level > 0 && styles.sub, pressed && styles.pressed]}
        >
          {head}
          <TurningChevron open={open.has(key)} size={14} />
        </Pressable>
        <Collapse open={open.has(key)}>{body}</Collapse>
      </View>
    );
  };
}

/** What a group or category adds up to, and its share. */
function Money({ side, total, share }: { side: 'expense' | 'income'; total: number; share: number }) {
  return (
    <>
      <ThemedText variant="rowTitle" style={[side === 'income' ? styles.in : styles.out]}>{formatRupiah(total)}</ThemedText>
      <ThemedText variant="rowDetail">{share.toFixed(1)}%</ThemedText>
    </>
  );
}

/** One group's spending by category, the biggest first; each opens to its transactions. */
export function CategoryList({ rows }: { rows: Transaction[] }) {
  const section = useSections();
  return breakdown(rows, 'expense')
    .flatMap((g) => g.categories)
    .map((c) => (
      <View key={c.key} style={styles.card}>
        {section(
          c.key,
          0,
          `${c.name}, category`,
          <Head icon={<Mark icon={c.icon} color={c.color} size={32} />} title={c.name} count={c.rows.length}>
            <Money side="expense" total={c.total} share={c.share} />
          </Head>,
          () => c.rows.map((t) => <Row key={t.id} item={t} dated />),
        )}
      </View>
    ));
}

/** The cycle's transactions: by day, or one side of profit and loss by group and category. */
export function HistoryList({ rows, view }: { rows: Transaction[]; view: HistoryView }) {
  const section = useSections();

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
              {sum.income ? <ThemedText variant="rowTitle" style={[styles.in]}>+{formatRupiah(sum.income)}</ThemedText> : null}
              {sum.expense ? <ThemedText variant="rowTitle" style={[styles.out]}>-{formatRupiah(sum.expense)}</ThemedText> : null}
            </Head>,
            () =>
              byGroup(day.rows).map((g) => {
                const part = totals(g.rows);
                return section(
                  `${day.key}:${g.key}`,
                  1,
                  `${g.name}, ${longDate(day.key)}`,
                  <Head icon={<Mark icon={g.icon} color={g.color} size={28} />} title={g.name} count={g.rows.length}>
                    {part.income ? <ThemedText variant="rowTitle" style={[styles.in]}>+{formatRupiah(part.income)}</ThemedText> : null}
                    {part.expense ? <ThemedText variant="rowTitle" style={[styles.out]}>-{formatRupiah(part.expense)}</ThemedText> : null}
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
  // Lending and borrowing is no expense or income, but the money did move: listed after, left out of the sums.
  const debts = rows.filter((t) => kindOf(t) === 'debt' && !pnlSide(t) && isMoneyIn(t) === (view === 'income'));
  if (!groups.length && !debts.length) return <ThemedText variant="caption" style={styles.none}>{view === 'expense' ? 'No expenses to show.' : 'No income to show.'}</ThemedText>;
  const grouped = groups.map((g) => (
    <View key={g.key} style={styles.card}>
      {section(
        `${view}:${g.key}`,
        0,
        g.name,
        <Head icon={<Mark icon={g.icon} color={g.color} size={32} />} title={g.name} count={g.rows.length}>
          <Money side={view} total={g.total} share={g.share} />
        </Head>,
        () =>
          g.categories.map((c) =>
            section(
              `${view}:${g.key}:${c.key}`,
              1,
              `${c.name}, category`,
              <Head icon={<Mark icon={c.icon} color={c.color} size={28} />} title={c.name} count={c.rows.length}>
                <Money side={view} total={c.total} share={c.share} />
              </Head>,
              () => c.rows.map((t) => <Row key={t.id} item={t} dated />),
            ),
          ),
      )}
    </View>
  ));
  if (!debts.length) return grouped;
  return [
    ...grouped,
    <View key="debts" style={styles.card}>
      {section(
        `${view}:debts`,
        0,
        'Lend & Borrow',
        <Head icon={<Mark icon={null} color={null} size={32} />} title="Lend & Borrow" count={debts.length}>
          <ThemedText variant="rowTitle" style={styles.moved}>{formatRupiah(debts.reduce((sum, t) => sum + Math.round(t.amount * 100), 0) / 100)}</ThemedText>
          <ThemedText variant="rowDetail">Not counted</ThemedText>
        </Head>,
        () => debts.map((t) => <Row key={t.id} item={t} dated />),
      )}
    </View>,
  ];
}

/** A group or category's emoji in its group's colour; the swap arrows for what has neither. */
function Mark({ icon, color, size }: { icon: string | null; color: string | null; size: number }) {
  if (icon && color) return <GroupIcon icon={icon} color={color} size={size} />;
  return (
    <View style={[styles.plain, { width: size, height: size }]}>
      <SwapIcon color={palette.brand} />
    </View>
  );
}

function Head({ icon, title, count, children }: { icon?: ReactNode; title: string; count: number; children: ReactNode }) {
  return (
    <View style={styles.headBody}>
      {icon}
      <View style={styles.title}>
        <ThemedText variant="rowTitle" numberOfLines={1}>
          {title}
        </ThemedText>
        <ThemedText variant="rowDetail">{count === 1 ? '1 transaction' : `${count} transactions`}</ThemedText>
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
      <Mark icon={item.category_icon} color={item.group_color} size={32} />
      <View style={styles.text}>
        <ThemedText variant="rowTitle" numberOfLines={1}>
          {item.flagged ? '🚩 ' : ''}
          {item.name}
        </ThemedText>
        <ThemedText variant="rowDetail" numberOfLines={1}>
          {where}
        </ThemedText>
        {item.description ? (
          <ThemedText variant="rowDetail" numberOfLines={1}>
            {item.description}
          </ThemedText>
        ) : null}
        {notes ? <ThemedText variant="rowDetail">{notes}</ThemedText> : null}
      </View>
      <ThemedText variant="rowTitle" style={[transfer ? styles.moved : incoming ? styles.in : styles.out]}>
        {transfer ? '' : incoming ? '+' : '-'}
        {formatRupiah(item.amount)}
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { ...floatingRow, overflow: 'hidden' },
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: 48, paddingRight: spacing.md, paddingVertical: spacing.sm },
  sub: { borderTopWidth: 1, borderTopColor: palette.appBorder },
  headBody: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  title: { flex: 1 },
  sums: { alignItems: 'flex-end' },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderTopWidth: 1, borderTopColor: palette.appBorder, backgroundColor: palette.appRowInset },
  plain: { alignItems: 'center', justifyContent: 'center', borderRadius: radius.full, backgroundColor: palette.brandTint },
  text: { flex: 1 },
  in: { color: palette.success },
  out: { color: palette.error },
  moved: { color: palette.transfer },
  pressed: { opacity: 0.8 },
  none: { textAlign: 'center', paddingVertical: spacing.lg },
});
