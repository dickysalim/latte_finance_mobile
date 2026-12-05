import { type Href } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { getSetting, listCardBills, listLoans, listRecurring, onAccountsChanged, onPlanningChanged } from '@/api';
import { householdToday } from '@/lib/dates';
import { currentDues, dayMonth, dueTotal, firstDueLine, passedDues, type Due, type DueKind } from '@/lib/dues';
import { lightFeel } from '@/lib/haptics';
import { wholeRupiah } from '@/lib/money';
import { useLoaded } from '@/lib/useLoaded';
import { useRouter } from '@/lib/useRouter';
import { colors, fontFamily, palette, radius, spacing } from '@/theme';
import { ChevronIcon } from '../icons';
import { Collapse } from '../collapse';
import { Enter, Press, Turn, useLeaving } from '../motion';
import { ThemedText } from '../themed-text';
import { EmptyCard, homeCard, Mark } from './pieces';
import { Reveal } from './reveal';

const KINDS: { kind: DueKind; label: string; route: string }[] = [
  { kind: 'bill', label: 'CC Bills', route: '/manage/cc-bills' },
  { kind: 'recurring', label: 'Recurrings', route: '/manage/recurring' },
  { kind: 'loan', label: 'Loan Payments', route: '/manage/loans' },
];
const STEP = 5;

/** A payment, a new transaction or an edit of a planned thing can each change these. */
function subscribe(listener: () => void) {
  const stops = [onPlanningChanged(listener), onAccountsChanged(listener)];
  return () => stops.forEach((stop) => stop());
}

async function load(span?: { from: string; to: string }) {
  const [bills, recurring, loans, { cycle_start_day: startDay }, today] = await Promise.all([listCardBills(), listRecurring(span?.from), listLoans(span?.from), getSetting(), householdToday()]);
  return { dues: span ? passedDues(bills, recurring, loans, span) : currentDues(bills, recurring, loans, today, startDay), today, passed: !!span };
}

/**
 * Card bills, recurrings and loan payments still to settle, one card each; a kind with nothing due has no card. On a
 * past cycle (`span`) the cards turn grey and show what is still unpaid from it.
 */
export function DueCards({ span, hidden }: { span?: { from: string; to: string }; hidden: boolean }) {
  const { data, failed, retry } = useLoaded(() => load(span), subscribe, span?.from ?? '', 'home-dues');
  if (!data) return failed ? <EmptyCard title="Could not load what is due" action={{ title: 'Try again', onPress: retry }} /> : null;
  return (
    <>
      {KINDS.map(({ kind, label, route }) => (
        <DueCard key={kind} kind={kind} label={label} route={route} list={data.dues[kind]} today={data.today} passed={data.passed} hidden={hidden} />
      ))}
    </>
  );
}

function DueCard({ kind, label, route, list, today, passed, hidden }: { kind: DueKind; label: string; route: string; list: Due[]; today: string; passed: boolean; hidden: boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [shown, setShown] = useState(STEP);
  const [more, setMore] = useState(false);
  // A row just paid folds away; the whole card with it when it was the last.
  const rows = useLeaving(list, 220);
  const { sum, varies } = dueTotal(list);
  const money = (amount: number) => (hidden ? 'Rp ••••••' : wholeRupiah(amount));
  const ink = passed ? styles.passedText : null;
  const mark = passed ? styles.passedMark : null;
  if (!rows.length) return null;
  const head = list.length ? list : rows.map((r) => r.item);
  return (
    <Collapse open={!!list.length}>
      {() => (
    <View style={[homeCard, passed && styles.passed]}>
      <Press
        feel="row"
        accessibilityRole="button"
        accessibilityLabel={`${label}, ${list.length}`}
        accessibilityState={{ expanded: open }}
        onPress={() => {
          lightFeel();
          setOpen(!open);
        }}
        style={({ pressed }) => [styles.closed, pressed && styles.pressed]}
      >
        <View style={styles.stack}>
          {head.slice(0, 3).map((d, i) => (
            <Mark key={d.id} icon={d.icon} color={d.color} size={30} style={[styles.stacked, i > 0 && styles.overlap, mark]} />
          ))}
        </View>
        <View style={styles.grow}>
          <ThemedText style={[styles.label, ink]}>
            {label} <ThemedText style={[styles.count, ink]}>{list.length}</ThemedText>
          </ThemedText>
          <ThemedText style={[styles.status, ink]} numberOfLines={1}>
            {passed ? 'Cycle has passed' : firstDueLine(head[0]!, today)}
          </ThemedText>
        </View>
        <View style={styles.sum}>
          <Enter on={String(hidden)} from={{ y: 3 }} ms={180}>
            <ThemedText style={[styles.amount, ink]}>{money(sum)}</ThemedText>
          </Enter>
          {varies ? <ThemedText style={[styles.varies, ink]}>+ {varies} varies</ThemedText> : null}
        </View>
        <Turn open={open}>
          <ChevronIcon direction="down" size={18} color={passed ? colors.passedText : palette.textHint} />
        </Turn>
      </Press>
      <Collapse open={open}>
        {() => (
        <View style={styles.rows}>
          {rows.slice(0, shown).map(({ item: d, leaving }, i) => {
            const late = !passed && d.date < today;
            const verb = d.income ? 'Receive' : 'Pay';
            return (
              <Collapse key={d.id} open={!leaving}>
                {() => (
              <Reveal index={i % STEP} more={more && i >= STEP}>
                <View style={styles.row}>
                  <Mark icon={d.icon} color={d.color} style={mark} />
                  <View style={styles.grow}>
                    <ThemedText style={[styles.when, late && styles.late, ink]}>
                      {passed ? 'Was due' : late ? 'Overdue ·' : 'Due'} {dayMonth(d.date)}
                    </ThemedText>
                    <ThemedText variant="rowTitle" style={ink} numberOfLines={1}>
                      {d.name}
                    </ThemedText>
                    <ThemedText style={[styles.rowAmount, ink]}>{d.amount ? money(d.amount) : 'Varies'}</ThemedText>
                  </View>
                  <Press
                    accessibilityRole="button"
                    accessibilityLabel={`${verb} ${d.name}`}
                    onPress={() => {
                      lightFeel();
                      router.push(`/manage/pay?kind=${kind}&id=${d.id}` as Href);
                    }}
                    style={({ pressed }) => [styles.pay, passed && styles.passedPay, pressed && styles.pressed]}
                  >
                    <ThemedText style={[styles.payText, ink]}>{verb}</ThemedText>
                  </Press>
                </View>
              </Reveal>
                )}
              </Collapse>
            );
          })}
          {list.length > shown ? (
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                lightFeel();
                setMore(true);
                setShown(shown + STEP);
              }}
              style={styles.foot}
            >
              <ThemedText style={[styles.footText, ink]}>Load {Math.min(STEP, list.length - shown)} more</ThemedText>
            </Pressable>
          ) : null}
          <Pressable accessibilityRole="button" onPress={() => router.push(route as Href)} style={styles.foot}>
            <ThemedText style={[styles.footText, ink]}>See all {label}</ThemedText>
            <ChevronIcon direction="right" size={16} color={passed ? colors.passedText : palette.textMuted} />
          </Pressable>
        </View>
        )}
      </Collapse>
    </View>
      )}
    </Collapse>
  );
}

const styles = StyleSheet.create({
  passed: { backgroundColor: colors.passed, boxShadow: 'none' },
  passedText: { color: colors.passedText },
  passedMark: { opacity: 0.65, filter: [{ grayscale: 1 }], borderColor: colors.passed },
  passedPay: { borderColor: '#BDB3AA' },
  closed: { height: 60, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14 },
  pressed: { backgroundColor: colors.latte100 },
  stack: { flexDirection: 'row', width: 66 },
  stacked: { borderWidth: 2, borderColor: palette.surface },
  overlap: { marginLeft: -12 },
  grow: { flex: 1, minWidth: 0 },
  label: { fontFamily: fontFamily.bodySemiBold, fontSize: 13, lineHeight: 18, color: palette.textHeading },
  count: { fontFamily: fontFamily.bodyMedium, fontSize: 13, color: palette.textHint },
  status: { fontFamily: fontFamily.body, fontSize: 11, lineHeight: 16, color: palette.warning },
  sum: { alignItems: 'flex-end' },
  amount: { fontFamily: fontFamily.bodySemiBold, fontSize: 12, lineHeight: 16, color: palette.textHeading, fontVariant: ['tabular-nums'] },
  varies: { fontFamily: fontFamily.bodyMedium, fontSize: 11, lineHeight: 15, color: palette.textHint },
  rows: { borderTopWidth: 1, borderTopColor: colors.latte100 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12, paddingHorizontal: 14, borderBottomWidth: 1, borderBottomColor: colors.latte100 },
  when: { fontFamily: fontFamily.body, fontSize: 11, lineHeight: 16, color: palette.textHint },
  late: { fontFamily: fontFamily.bodySemiBold, color: palette.error },
  rowAmount: { fontFamily: fontFamily.body, fontSize: 13, lineHeight: 18, color: palette.textHint, fontVariant: ['tabular-nums'] },
  pay: { minWidth: 62, alignItems: 'center', paddingVertical: 7, paddingHorizontal: 14, borderRadius: radius.full, borderWidth: 1, borderColor: colors.latte300 },
  payText: { fontFamily: fontFamily.bodySemiBold, fontSize: 12, lineHeight: 16, color: palette.textMuted },
  foot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, padding: spacing.md - 3 },
  footText: { fontFamily: fontFamily.bodySemiBold, fontSize: 12, lineHeight: 16, color: palette.textMuted },
});
