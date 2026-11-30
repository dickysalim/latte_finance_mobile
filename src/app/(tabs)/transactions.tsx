import { useFocusEffect, useRouter, type Href } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { getSetting, listTransactionsBetween, onAccountsChanged, onCategoriesChanged, transactionSpan } from '@/api';
import { useAuth } from '@/auth/provider';
import { AppScreen } from '@/components/app-screen';
import { Button } from '@/components/button';
import { ChoicePills } from '@/components/choice-pills';
import { HistoryList, type HistoryView } from '@/components/history-list';
import { ChevronIcon, FilterIcon } from '@/components/icons';
import { recentMonths, type MonthOption } from '@/components/month-slider';
import { Notice } from '@/components/notice';
import { ThemedText } from '@/components/themed-text';
import { cycleMonth, daysOn, fromIso, monthsOn } from '@/lib/calendar';
import { householdToday } from '@/lib/dates';
import { applyFilters, filterCount, totals } from '@/lib/history';
import { setHistory, useHistory, useHouseholdHistory } from '@/lib/historyStore';
import { formatRupiah } from '@/lib/money';
import { fontFamily, floatingRow, palette, radius, spacing } from '@/theme';

const VIEWS = [
  { value: 'daily', label: 'Daily' },
  { value: 'expense', label: 'Expense' },
  { value: 'income', label: 'Income' },
] as const;

type Cycles = { startDay: number; today: string; current: string; first: string; last: string };

/** A picker key, as the month slider writes it. */
const keyOf = (month: string) => `${fromIso(month)!.year}-${fromIso(month)!.month + 1}`;

function cycleMonths({ first, last }: Cycles) {
  const from = fromIso(first)!;
  const to = fromIso(last)!;
  return recentMonths(new Date(to.year, to.month, 1), (to.year - from.year) * 12 + to.month - from.month + 1);
}

/** The first and last day of the picked cycle. */
function range(selected: string, startDay: number) {
  const [year, month] = selected.split('-');
  const start = monthsOn(`${year}-${month!.padStart(2, '0')}-01`, 0, startDay);
  return { from: start, to: daysOn(monthsOn(start, 1, startDay), -1) };
}

/** "Day 8 of 30" for the cycle we are in, nothing for another one. */
function dayCount(from: string, to: string, today: string) {
  const days = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86_400_000) + 1;
  return today >= from && today <= to ? `Day ${days(from, today)} of ${days(from, to)}` : '';
}

/** An arrow of the cycle picker; off when there is no month that way. */
function Step({ label, direction, to, onPick }: { label: string; direction: 'left' | 'right'; to?: MonthOption; onPick: (key: string) => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !to }}
      disabled={!to}
      onPress={() => to && onPick(to.key)}
      hitSlop={8}
      style={[styles.step, !to && styles.stepOff]}
    >
      <ChevronIcon direction={direction} size={18} color={palette.brand} />
    </Pressable>
  );
}

/** Transactions (story 51): a whole cycle, by day or by category, narrowed by search and filters. */
export default function TransactionsScreen() {
  const router = useRouter();
  const { me } = useAuth();
  useHouseholdHistory(me?.household_id ?? '');
  const { filters, search, rows } = useHistory();
  const [cycles, setCycles] = useState<Cycles | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [view, setView] = useState<HistoryView>('daily');
  const [loaded, setLoaded] = useState('');
  const [failed, setFailed] = useState(false);
  const [version, setVersion] = useState(0);
  const again = useCallback(() => setVersion((n) => n + 1), []);

  useEffect(() => onAccountsChanged(again), [again]);
  useEffect(() => onCategoriesChanged(again), [again]);
  // Someone else in the household may have added some since the last visit.
  const visited = useRef(false);
  useFocusEffect(
    useCallback(() => {
      if (visited.current) again();
      visited.current = true;
    }, [again]),
  );

  useEffect(() => {
    let alive = true;
    Promise.all([getSetting(), householdToday(), transactionSpan()])
      .then(([{ cycle_start_day: startDay }, today, span]) => {
        if (!alive) return;
        const current = cycleMonth(today, startDay);
        const used = span ? [cycleMonth(span.first, startDay), cycleMonth(span.last, startDay), current] : [current];
        used.sort();
        setCycles({ startDay, today, current, first: used[0]!, last: used.at(-1)! });
      })
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
    };
  }, [version]);

  const selected = cycles ? (picked ?? keyOf(cycles.current)) : '';
  const span = cycles ? range(selected, cycles.startDay) : null;
  const from = span?.from;
  const to = span?.to;

  useEffect(() => {
    if (!from || !to) return;
    let alive = true;
    listTransactionsBetween(from, to)
      .then((found) => {
        if (!alive) return;
        setHistory({ rows: found });
        setLoaded(from);
        setFailed(false);
      })
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
    };
  }, [from, to, version]);

  // The rows of another cycle are not shown under this one's name.
  const current = rows && from && loaded === from ? rows : null;
  const shown = current ? applyFilters(current, filters, search) : null;
  const sum = shown ? totals(shown) : null;
  const count = filterCount(filters);
  const months = cycles ? cycleMonths(cycles) : [];
  const at = months.findIndex((m) => m.key === selected);
  const money = (value: number | undefined) => (value === undefined ? 'Rp …' : `${value < 0 ? '-' : ''}${formatRupiah(Math.abs(value))}`);

  return (
    <AppScreen>
      {/* The cycle and its totals in one card. The heights are held while loading, so the page does not jump. */}
      <View style={styles.totals}>
        <View style={styles.cycle}>
          <Step label="Previous month" direction="left" to={months[at - 1]} onPick={setPicked} />
          <View style={styles.month}>
            <ThemedText variant="bodyStrong">{months[at] ? `${months[at].label} ${months[at].year}` : ' '}</ThemedText>
            {/* Blank for another cycle, so the card keeps its height. */}
            <ThemedText variant="caption" style={styles.day}>
              {(cycles && span && dayCount(span.from, span.to, cycles.today)) || ' '}
            </ThemedText>
          </View>
          <Step label="Next month" direction="right" to={months[at + 1]} onPick={setPicked} />
        </View>
        {[
          { label: 'Income', value: sum?.income, tone: styles.in },
          { label: 'Expense', value: sum?.expense, tone: styles.out },
          { label: 'Net', value: sum?.net, tone: undefined },
        ].map((t) => (
          <View key={t.label} style={styles.total}>
            <ThemedText variant="caption">{t.label}</ThemedText>
            <ThemedText variant="bodyStrong" style={t.tone} numberOfLines={1}>
              {money(t.value)}
            </ThemedText>
          </View>
        ))}
      </View>

      <View style={styles.tools}>
        <TextInput
          accessibilityLabel="Search transactions"
          placeholder="Search transactions"
          placeholderTextColor={palette.textPlaceholder}
          value={search}
          onChangeText={(value) => setHistory({ search: value })}
          maxLength={100}
          style={styles.search}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={count ? `Filters, ${count} on` : 'Filters'}
          onPress={() => router.push('/transaction-filters' as Href)}
          style={[styles.filter, count > 0 && styles.filterOn]}
        >
          <FilterIcon color={count ? palette.onBrand : palette.brand} />
          {count ? <ThemedText style={styles.count}>{count}</ThemedText> : null}
        </Pressable>
      </View>

      <ChoicePills options={VIEWS} value={view} onChange={setView} />

      {failed ? (
        <>
          <Notice tone="error">Could not load your transactions. Please try again.</Notice>
          <Button title="Try again" variant="secondary" onPress={again} />
        </>
      ) : !shown ? (
        <ActivityIndicator color={palette.brand} />
      ) : shown.length === 0 ? (
        <ThemedText variant="caption" style={styles.centered}>
          {current!.length ? 'Nothing matches the search and filters.' : 'No transactions in this cycle.'}
        </ThemedText>
      ) : (
        <View style={styles.list}>
          <HistoryList key={from} rows={shown} view={view} />
        </View>
      )}
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  cycle: { flexDirection: 'row', alignItems: 'center', paddingBottom: spacing.sm, marginBottom: spacing.xs, borderBottomWidth: 1, borderBottomColor: palette.appBorder },
  month: { flex: 1, alignItems: 'center' },
  day: { fontSize: 12 },
  step: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
  stepOff: { opacity: 0.25 },
  centered: { textAlign: 'center' },
  // One line each: three side by side cut off amounts in the millions.
  totals: { ...floatingRow, padding: spacing.md, gap: spacing.xs },
  total: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  in: { color: palette.success },
  out: { color: palette.error },
  tools: { flexDirection: 'row', gap: spacing.sm },
  search: {
    flex: 1,
    minWidth: 0,
    height: 44,
    paddingHorizontal: spacing.md,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: palette.borderStrong,
    backgroundColor: palette.surface,
    fontFamily: fontFamily.bodyMedium,
    // 16 keeps mobile browsers from zooming in on focus.
    fontSize: 16,
    color: palette.textHeading,
  },
  filter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xs, minWidth: 44, height: 44, paddingHorizontal: spacing.sm, borderRadius: radius.full, borderWidth: 1, borderColor: palette.borderStrong, backgroundColor: palette.surface },
  filterOn: { backgroundColor: palette.brand, borderColor: palette.brand },
  count: { fontFamily: fontFamily.bodySemiBold, fontSize: 13, color: palette.onBrand },
  list: { gap: spacing.sm },
});
