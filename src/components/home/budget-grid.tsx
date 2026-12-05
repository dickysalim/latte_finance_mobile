import { type Href } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { listBudgets, onAccountsChanged, onPlanningChanged, type Budget } from '@/api';
import { shortNumber } from '@/lib/money';
import { useLoaded } from '@/lib/useLoaded';
import { useRouter } from '@/lib/useRouter';
import { colors, fontFamily, palette, spacing } from '@/theme';
import { ThemedText } from '../themed-text';
import { EmptyCard, homeCard, SectionHead } from './pieces';

const MOST = 6;
const RING = 44;
const R = 19.5;
const AROUND = 2 * Math.PI * R;

function subscribe(listener: () => void) {
  const stops = [onPlanningChanged(listener), onAccountsChanged(listener)];
  return () => stops.forEach((stop) => stop());
}

/** Monthly budgets of the cycle holding `date` (the current one when left out), two to a row. */
export function BudgetGrid({ date, hidden }: { date?: string; hidden: boolean }) {
  const router = useRouter();
  const { data, failed, retry } = useLoaded(() => listBudgets(date), subscribe, date ?? '');
  const budgets = data?.filter((b) => b.state === 'active' && b.period_type === 'monthly_cycle').slice(0, MOST);
  // On Home a budget opens what was spent on it that cycle.
  const open = (id: string) => router.push(`/manage/budget-transactions?id=${id}${date ? `&date=${date}` : ''}` as Href);
  return (
    <>
      <SectionHead title="Budgets" onSeeAll={budgets?.length ? () => router.push('/manage/budgets' as Href) : undefined} />
      {!budgets ? (
        failed ? (
          <EmptyCard title="Could not load your budgets" action={{ title: 'Try again', onPress: retry }} />
        ) : (
          <View style={styles.waiting} />
        )
      ) : budgets.length === 0 ? (
        <EmptyCard title={date ? 'No budgets that month' : 'No budgets yet'} hint="Set one to see what is left each month." action={{ title: 'See budgets', onPress: () => router.push('/manage/budgets' as Href) }} />
      ) : (
        <View style={styles.grid}>
          {budgets.map((b) => (
            <BudgetTile key={b.id} budget={b} hidden={hidden} onPress={() => open(b.id)} />
          ))}
        </View>
      )}
    </>
  );
}

function BudgetTile({ budget: b, hidden, onPress }: { budget: Budget; hidden: boolean; onPress: () => void }) {
  const used = b.cycle_amount > 0 ? b.spent / b.cycle_amount : 0;
  const tone = used > 1 ? palette.error : used >= 0.8 ? palette.warning : palette.brand;
  const left = b.cycle_amount - b.spent;
  const money = (v: number) => (hidden ? '••••' : shortNumber(v));
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`Open budget ${b.target_name}`} onPress={onPress} style={({ pressed }) => [styles.tile, pressed && styles.pressed]}>
      <View style={styles.top}>
        <View style={styles.ring}>
          <Svg width={RING} height={RING} style={styles.turn}>
            <Circle cx={RING / 2} cy={RING / 2} r={R} stroke={colors.latte100} strokeWidth={5} fill="none" />
            <Circle cx={RING / 2} cy={RING / 2} r={R} stroke={tone} strokeWidth={5} fill="none" strokeDasharray={`${Math.min(1, used) * AROUND} ${AROUND}`} />
          </Svg>
          <ThemedText style={styles.emoji}>{b.target_icon}</ThemedText>
        </View>
        <View style={styles.grow}>
          <ThemedText style={styles.name} numberOfLines={1}>
            {b.target_name}
          </ThemedText>
          <ThemedText variant="rowDetail">{Math.round(used * 100)}% used</ThemedText>
        </View>
      </View>
      <ThemedText style={styles.spent} numberOfLines={1}>
        {money(b.spent)} <ThemedText style={styles.of}>/ {money(b.cycle_amount)}</ThemedText>
      </ThemedText>
      <ThemedText variant="rowDetail" style={left < 0 && styles.over}>
        {money(Math.abs(left))} {left < 0 ? 'over' : 'left'}
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  waiting: { height: 114 },
  // Two to a row: grows to half, never to the whole when alone.
  tile: { ...homeCard, width: '48%', flexGrow: 1, maxWidth: '48.7%', padding: 14 },
  pressed: { transform: [{ scale: 0.99 }] },
  top: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: spacing.sm + 2 },
  ring: { width: RING, height: RING, alignItems: 'center', justifyContent: 'center' },
  turn: { position: 'absolute', transform: [{ rotate: '-90deg' }] },
  emoji: { fontSize: 19, lineHeight: 26 },
  grow: { flex: 1, minWidth: 0 },
  name: { fontFamily: fontFamily.bodySemiBold, fontSize: 12, lineHeight: 16, color: palette.textHeading },
  spent: { fontFamily: fontFamily.headingSemiBold, fontSize: 15, lineHeight: 20, color: palette.textHeading },
  of: { fontFamily: fontFamily.body, fontSize: 12, color: palette.textHint },
  over: { color: palette.error },
});
