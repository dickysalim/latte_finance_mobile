import { Pressable, StyleSheet, View } from 'react-native';
import Reanimated from 'react-native-reanimated';

import type { Recurring } from '@/api';
import { longDate } from '@/lib/calendar';
import { formatRupiah } from '@/lib/money';
import { transition } from '@/lib/motion';
import type { Settled } from '@/lib/useSettling';
import { palette, radius } from '@/theme';
import { Button } from '../button';
import { GroupIcon } from '../group-icon';
import { ThemedText } from '../themed-text';
import { Pill } from './ranked-card';
import { Stamp } from './stamp';

/** What one comes to: its own amount, the average of what was paid on a varying one, or nothing yet. */
export const likely = (r: Recurring) => r.amount || r.average_amount || 0;

function pillOf(r: Recurring) {
  if (r.state === 'upcoming') return { label: 'Not started', tone: 'warn' as const };
  if (r.state === 'ended') return { label: 'Ended', tone: 'grey' as const };
  return r.kind === 'income' ? { label: 'Income', tone: 'good' as const } : { label: 'Expense', tone: 'bad' as const };
}

function statusOf(r: Recurring, paid: boolean) {
  if (r.state === 'upcoming') return `Starts ${longDate(r.start_date)}`;
  if (r.state === 'ended') return `Ended ${longDate(r.end_date!)}`;
  if (paid) return r.kind === 'income' ? 'Received this cycle' : 'Paid this cycle';
  return `${r.overdue ? `⚠ Overdue since ${longDate(r.due_date)}` : `Due ${longDate(r.due_date)}`}${r.auto_settle ? ' · Auto' : ''}`;
}

/** One recurring as a row of the list card. Tapping it opens it; Pay or Receive opens the payment page. */
export function RecurringRow({ item: r, settled, onOpen, onPay }: { item: Recurring; settled: Settled; onOpen: () => void; onPay: () => void }) {
  const paid = settled.state === 'paid';
  const verb = r.kind === 'income' ? 'Receive' : 'Pay';
  const faded = paid || r.state === 'ended';
  const late = r.overdue && !paid;
  return (
    <Reanimated.View style={[styles.row, settled.stamping && transition(['backgroundColor'], 300, 'quiet', 220), paid && styles.paid]}>
      <Pressable accessibilityRole="button" accessibilityLabel={`Edit recurring ${r.name}`} onPress={onOpen} style={({ pressed }) => [styles.hit, pressed && styles.pressed]}>
        <Reanimated.View style={[styles.body, settled.stamping && transition(['opacity'], 300, 'quiet', 220), faded && styles.faded]}>
        <GroupIcon icon={r.category_icon} color={r.color} size={38} />
        <View style={styles.words}>
          <Pill {...pillOf(r)} />
          <ThemedText variant="rowTitle">{r.name}</ThemedText>
          <ThemedText style={[styles.small, late && styles.late]}>{statusOf(r, paid)}</ThemedText>
          <ThemedText style={styles.amount}>
            {likely(r) ? formatRupiah(likely(r)) : 'Varies'}
            {!r.amount && likely(r) ? <ThemedText style={styles.small}> est.</ThemedText> : null}
          </ThemedText>
        </View>
        </Reanimated.View>
      </Pressable>
      {paid ? (
        <Stamp label="SETTLED" landing={settled.stamping} />
      ) : r.state === 'active' ? (
        <Button title={verb} accessibilityLabel={`${verb} ${r.name}`} variant="secondary" compact onPress={onPay} style={styles.pay} />
      ) : null}
    </Reanimated.View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingRight: 14 },
  paid: { backgroundColor: palette.successSurface },
  body: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, paddingRight: 0 },
  hit: { flex: 1, minWidth: 0 },
  pressed: { opacity: 0.7 },
  faded: { opacity: 0.5 },
  words: { flex: 1, minWidth: 0, gap: 1 },
  small: { fontSize: 11, lineHeight: 15, color: palette.textHint },
  late: { color: palette.error },
  amount: { fontSize: 14, lineHeight: 20, color: palette.textHeading, fontVariant: ['tabular-nums'] },
  pay: { width: 80, minHeight: 34, borderRadius: radius.full },
});
