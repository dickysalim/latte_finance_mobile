import { type Href } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { listTransactionsBetween, onAccountsChanged, onCategoriesChanged, type Transaction } from '@/api';
import { fromIso, longDate } from '@/lib/calendar';
import { lightFeel, selectionFeel } from '@/lib/haptics';
import { byCategory, byDay, byGroup, categoryName, cycleSummary, isTransfer, moneyIn, ranked, total, totalOf, uncountedDebts, type Section, type Side } from '@/lib/homeTransactions';
import { shortNumber, wholeRupiah } from '@/lib/money';
import { useOpenTransaction } from '@/lib/openTransaction';
import { useLoaded } from '@/lib/useLoaded';
import { useRouter } from '@/lib/useRouter';
import { colors, fontFamily, palette, radius, shadows } from '@/theme';
import { ChevronIcon } from '../icons';
import { Collapse } from '../collapse';
import { Enter, Glide, Press, Turn } from '../motion';
import { ThemedText } from '../themed-text';
import { EmptyCard, homeCard, Mark, SectionHead } from './pieces';
import { Reveal } from './reveal';

const TABS = [
  { value: 'daily', label: 'Daily' },
  { value: 'expense', label: 'Expense' },
  { value: 'income', label: 'Income' },
] as const;
type Reading = (typeof TABS)[number]['value'];

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
/** From a million a row's amount is cut to M or B, so the name keeps its room. */
const LONG = 1e6;

function subscribe(listener: () => void) {
  const stops = [onAccountsChanged(listener), onCategoriesChanged(listener)];
  return () => stops.forEach((stop) => stop());
}

const mask = (hidden: boolean, text: string) => (hidden ? 'Rp ••••••' : text);

/** A cycle's transactions on Home: what it added up to, then the list by day or by category. */
export function TransactionsPanel({ span, change, hidden }: { span?: { from: string; to: string }; change: number | null; hidden: boolean }) {
  const router = useRouter();
  const { data: rows, failed, retry } = useLoaded(() => (span ? listTransactionsBetween(span.from, span.to) : Promise.resolve(null)), subscribe, span?.from ?? '', 'home-tx');
  const [view, setView] = useState<Reading>('daily');
  const [side, setSide] = useState(1);
  const pick = (next: Reading) => {
    setSide(TABS.findIndex((t) => t.value === next) > TABS.findIndex((t) => t.value === view) ? 1 : -1);
    setView(next);
  };
  return (
    <>
      <SectionHead title="Transactions" onSeeAll={() => router.push('/transactions' as Href)} />
      <Enter on={String(hidden)} from={{ y: 3 }} ms={180}>
        <Enter on={span?.from} from={{ y: 3 }} ms={180} delay={40}>
          <Summary rows={rows} change={change} hidden={hidden} />
        </Enter>
      </Enter>
      <Tabs value={view} onChange={pick} />
      {failed && !rows ? (
        <EmptyCard title="Could not load your transactions" hint="Check the connection and try again." action={{ title: 'Try again', onPress: retry }} />
      ) : !rows ? (
        <View style={[homeCard, styles.waiting]} />
      ) : (
        <Enter on={view} from={{ x: 18 * side }} ms={220}>
          <Enter on={String(hidden)} from={{ y: 3 }} ms={180}>
            <List key={`${span?.from}${view}`} rows={rows} view={view} hidden={hidden} />
          </Enter>
        </Enter>
      )}
    </>
  );
}

function Summary({ rows, change, hidden }: { rows: Transaction[] | null; change: number | null; hidden: boolean }) {
  const sums = rows && change !== null ? cycleSummary(rows, change) : null;
  const has = !!rows?.length && !!sums;
  const value = (v: number) => (has ? mask(hidden, `${v > 0 ? '+' : v < 0 ? '-' : ''}${wholeRupiah(Math.abs(v))}`) : '—');
  const tone = (v: number) => (!has || !v ? styles.grey : v > 0 ? styles.in : styles.out);
  const line = (label: string, text: string, style: object, strong = false) => (
    <View style={[styles.line, strong && styles.net]}>
      <ThemedText style={[styles.lineLabel, strong && styles.netLabel]}>{label}</ThemedText>
      <ThemedText style={[styles.lineValue, strong && styles.netValue, style]}>{text}</ThemedText>
    </View>
  );
  return (
    <View style={[homeCard, styles.summary]}>
      {line('Income', value(sums?.income ?? 0), tone(sums?.income ?? 0))}
      {line('Expense', value(-(sums?.expense ?? 0)), tone(-(sums?.expense ?? 0)))}
      {line('Not counted', has ? `(${value(sums!.notCounted)})` : '—', styles.grey)}
      {line('Net change', value(sums?.change ?? 0), tone(sums?.change ?? 0), true)}
    </View>
  );
}

/** The three ways to read the list; the highlight glides to the one picked. */
function Tabs({ value, onChange }: { value: Reading; onChange: (v: Reading) => void }) {
  const [width, setWidth] = useState(0);
  const at = TABS.findIndex((t) => t.value === value);
  const each = Math.max(0, (width - 8 - 8) / TABS.length);
  return (
    <View style={styles.tabs} accessibilityRole="tablist" onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      {width ? <Glide x={at * (each + 4)} ms={140} style={[styles.highlight, { width: each }]} /> : null}
      {TABS.map((t) => (
        <Pressable
          key={t.value}
          accessibilityRole="tab"
          accessibilityState={{ selected: t.value === value }}
          onPress={() => {
            if (t.value === value) return;
            selectionFeel();
            onChange(t.value);
          }}
          style={[styles.tab, !width && t.value === value && styles.highlightStill]}
        >
          <ThemedText style={[styles.tabText, t.value === value && styles.tabTextOn]}>{t.label}</ThemedText>
        </Pressable>
      ))}
    </View>
  );
}

/** Which sections are open. */
function useOpened(first?: string) {
  const [opened, setOpened] = useState<Record<string, boolean>>(first ? { [first]: true } : {});
  return {
    isOpen: (key: string) => !!opened[key],
    toggle: (key: string) => {
      lightFeel();
      setOpened((now) => ({ ...now, [key]: !now[key] }));
    },
  };
}

function List({ rows, view, hidden }: { rows: Transaction[]; view: Reading; hidden: boolean }) {
  const days = view === 'daily' ? byDay(rows) : [];
  // The newest day starts open, its groups closed.
  const opened = useOpened(days[0]?.key);
  if (!rows.length) return <EmptyCard title="No transactions in this cycle." />;

  const money = (amount: number, tone: object, sign = '') => (
    <ThemedText style={[styles.sums, tone]} numberOfLines={1}>
      {mask(hidden, `${sign}${wholeRupiah(amount)}`)}
    </ThemedText>
  );
  const inOut = (list: Transaction[]) => {
    const income = totalOf(list, 'income');
    const expense = totalOf(list, 'expense');
    return (
      <>
        {income ? money(income, styles.in, '+') : null}
        {expense ? money(expense, styles.out, '-') : null}
      </>
    );
  };
  const transactions = (list: Transaction[], dated: boolean) => list.map((t, i) => <Reveal key={t.id} index={i}><PanelRow item={t} dated={dated} hidden={hidden} /></Reveal>);
  const section = (key: string, level: number, mark: Section | null, title: ReactNode, count: number, right: ReactNode, body: () => ReactNode, first = false) => (
    <View key={key} style={!first && styles.divided}>
      <Press
        feel="row"
        accessibilityRole="button"
        accessibilityState={{ expanded: opened.isOpen(key) }}
        onPress={() => opened.toggle(key)}
        style={({ pressed }) => [styles.sectionHead, level > 0 && styles.inset, level > 1 && styles.deeper, { paddingLeft: 14 + level * 10 }, pressed && styles.pressed]}
      >
        {mark ? <Mark icon={mark.icon} color={mark.color} size={level ? 28 : 32} /> : null}
        <View style={styles.grow}>
          <ThemedText style={styles.sectionTitle} numberOfLines={mark ? 1 : undefined}>
            {title}
          </ThemedText>
          <ThemedText variant="rowDetail">{count === 1 ? '1 transaction' : `${count} transactions`}</ThemedText>
        </View>
        <View style={styles.right}>{right}</View>
        <Turn open={opened.isOpen(key)}>
          <ChevronIcon direction="down" size={18} color={palette.textHint} />
        </Turn>
      </Press>
      <Collapse open={opened.isOpen(key)}>{() => <View style={styles.body}>{body()}</View>}</Collapse>
    </View>
  );

  if (view === 'daily') {
    return (
      <View style={homeCard}>
        {days.map((day, i) =>
          section(day.key, 0, null, <DayTitle date={day.key} />, day.rows.length, inOut(day.rows), () =>
            byGroup(day.rows).map((g) => section(`${day.key}:${g.key}`, 1, g, g.name, g.rows.length, inOut(g.rows), () => transactions(g.rows, false))), i === 0),
        )}
      </View>
    );
  }

  const of: Side = view;
  const counted = rows.filter((t) => totalOf([t], of));
  const whole = totalOf(counted, of);
  const tone = of === 'income' ? styles.in : styles.out;
  const shared = (sum: number) => (
    <>
      {money(sum, tone)}
      <ThemedText variant="rowDetail">{((sum / whole) * 100).toFixed(1)}%</ThemedText>
    </>
  );
  const debts = uncountedDebts(rows, of);
  if (!counted.length && !debts.length) return <EmptyCard title={of === 'expense' ? 'No expenses to show.' : 'No income to show.'} />;
  return (
    <View style={homeCard}>
      {ranked(byGroup(counted), of).map((g, i) =>
        section(g.key, 0, g, g.name, g.rows.length, shared(g.sum), () => ranked(byCategory(g.rows), of).map((c) => section(`${g.key}:${c.key}`, 1, c, c.name, c.rows.length, shared(c.sum), () => transactions(c.rows, true))), i === 0),
      )}
      {debts.length
        ? section(
            'debts',
            0,
            { key: 'debts', name: 'Lend & Borrow', icon: null, color: null, rows: debts },
            'Lend & Borrow',
            debts.length,
            <>
              <ThemedText style={[styles.sums, styles.grey]}>({mask(hidden, wholeRupiah(total(debts)))})</ThemedText>
              <ThemedText variant="rowDetail">Not counted</ThemedText>
            </>,
            () => transactions(debts, true),
            !counted.length,
          )
        : null}
    </View>
  );
}

/** "Thursday, 3 Dec 2026", with Saturday and Sunday in red. */
function DayTitle({ date }: { date: string }) {
  const d = fromIso(date)!;
  const weekday = new Date(d.year, d.month, d.day).getDay();
  return (
    <>
      <ThemedText style={[styles.sectionTitle, weekday % 6 === 0 && styles.out]}>{WEEKDAYS[weekday]}</ThemedText>, {longDate(date)}
    </>
  );
}

/** One transaction as a row inside a card. Tapping it opens it. */
export function PanelRow({ item: t, dated, hidden = false, style }: { item: Transaction; dated: boolean; hidden?: boolean; style?: StyleProp<ViewStyle> }) {
  const open = useOpenTransaction();
  const transfer = isTransfer(t);
  const sign = transfer ? '' : moneyIn(t) ? '+' : '-';
  const amount = Math.trunc(t.amount);
  const tone = transfer ? styles.moved : moneyIn(t) ? styles.in : styles.out;
  return (
    <Press feel="row" accessibilityRole="button" accessibilityLabel={`Open ${t.name}`} onPress={() => open(t)} style={({ pressed }) => [styles.row, style, pressed && styles.pressed]}>
      <Mark icon={transfer ? null : t.category_icon} color={transfer ? null : t.group_color} />
      <View style={styles.grow}>
        <ThemedText style={styles.category} numberOfLines={1}>
          {categoryName(t)}
        </ThemedText>
        <ThemedText style={styles.name} numberOfLines={2}>
          {t.name}
        </ThemedText>
        <ThemedText variant="rowDetail" numberOfLines={1}>
          {transfer ? `${t.account_name} to ${t.other_account_name}` : t.account_name}
        </ThemedText>
        {dated ? <ThemedText variant="rowDetail">{longDate(t.date)}</ThemedText> : null}
      </View>
      <View style={styles.value}>
        <ThemedText style={[styles.valueText, tone]} numberOfLines={1}>
          {mask(hidden, amount >= LONG ? `${sign}Rp ${shortNumber(t.amount)}` : `${sign}${wholeRupiah(t.amount)}`)}
        </ThemedText>
      </View>
    </Press>
  );
}

const styles = StyleSheet.create({
  waiting: { height: 156 },
  summary: { paddingVertical: 8, paddingHorizontal: 14 },
  line: { height: 30, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  net: { height: 38, marginTop: 4, borderTopWidth: 1, borderTopColor: colors.latte100 },
  lineLabel: { fontFamily: fontFamily.body, fontSize: 12, lineHeight: 16, color: palette.textHint },
  netLabel: { fontFamily: fontFamily.bodySemiBold, color: palette.textHeading },
  lineValue: { fontFamily: fontFamily.bodyMedium, fontSize: 13, lineHeight: 18, fontVariant: ['tabular-nums'] },
  netValue: { fontFamily: fontFamily.bodySemiBold, fontSize: 15, lineHeight: 20 },
  grey: { color: palette.textHint },
  in: { color: palette.success },
  out: { color: palette.error },
  moved: { color: palette.transfer },
  tabs: { flexDirection: 'row', gap: 4, padding: 4, borderRadius: radius.full, backgroundColor: colors.latte100 },
  highlight: { position: 'absolute', left: 4, top: 4, bottom: 4, borderRadius: radius.full, backgroundColor: palette.surface, boxShadow: '0 1px 4px rgba(0, 0, 0, 0.12)' },
  highlightStill: { backgroundColor: palette.surface, boxShadow: shadows.row },
  tab: { flex: 1, height: 34, alignItems: 'center', justifyContent: 'center', borderRadius: radius.full },
  tabText: { fontFamily: fontFamily.bodyMedium, fontSize: 13, lineHeight: 18, color: palette.textHint },
  tabTextOn: { color: palette.textHeading },
  divided: { borderTopWidth: 1, borderTopColor: colors.latte100 },
  sectionHead: { minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8, paddingRight: 14 },
  inset: { backgroundColor: '#FBF8F5' },
  deeper: { backgroundColor: palette.surface },
  pressed: { backgroundColor: colors.latte100 },
  grow: { flex: 1, minWidth: 0 },
  sectionTitle: { fontFamily: fontFamily.bodySemiBold, fontSize: 13, lineHeight: 18, color: palette.textHeading },
  right: { alignItems: 'flex-end' },
  sums: { fontFamily: fontFamily.headingSemiBold, fontSize: 12.5, lineHeight: 18, fontVariant: ['tabular-nums'] },
  body: { borderTopWidth: 1, borderTopColor: colors.latte100, backgroundColor: colors.latte50 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12, paddingHorizontal: 14, borderTopWidth: 1, borderTopColor: colors.latte100, backgroundColor: '#FBF8F5' },
  category: { fontFamily: fontFamily.bodySemiBold, fontSize: 13, lineHeight: 18, color: palette.textHeading },
  name: { fontFamily: fontFamily.body, fontSize: 12, lineHeight: 16, color: palette.textHeading, marginVertical: 1 },
  // A column of its own: the name side never crosses into it.
  value: { width: 88, alignItems: 'flex-end' },
  valueText: { fontFamily: fontFamily.body, fontSize: 14, lineHeight: 20, fontVariant: ['tabular-nums'] },
});
