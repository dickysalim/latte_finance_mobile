import { useState } from 'react';
import { Animated, StyleSheet, View } from 'react-native';

import type { SolmsProposal } from '@/api';
import type { AccountIconKey } from '@/lib/accountIcons';
import { longDate } from '@/lib/calendar';
import { DEFAULT_GROUP_COLOR } from '@/lib/groupStyle';
import { toFormProblem } from '@/lib/errors';
import { formatRupiah } from '@/lib/money';
import { useStamp } from '@/lib/useStamp';
import { floatingRow, fontFamily, palette, radius, spacing } from '@/theme';
import { AccountIcon } from './account-icon';
import { Button } from './button';
import { GroupIcon } from './group-icon';
import { SwapIcon } from './icons';
import { ThemedText } from './themed-text';
import { TypePill } from './type-pill';

const STATES = {
  // Waiting needs no badge: the button says it.
  pending: { badge: null, ink: palette.textHint, surface: palette.background, stamp: null, note: 'Reply to change it' },
  confirmed: { badge: 'Confirmed', ink: palette.success, surface: palette.successSurface, stamp: 'CONFIRMED', note: 'Saved to Transactions' },
  revised: { badge: 'Not confirmed', ink: palette.textHint, surface: palette.background, stamp: 'REVISED', note: 'Not saved' },
  cancelled: { badge: 'Not confirmed', ink: palette.textHint, surface: palette.background, stamp: 'CANCELLED', note: 'Not saved' },
} as const;

const AMOUNTS = { expense: palette.error, income: palette.success, transfer: palette.transfer };

/** A category's emoji on its group's colour. A receipt has its own mark, a transfer the swap arrows. */
function Mark({ icon, color, size }: { icon?: string; color?: string; size: number }) {
  if (icon) return <GroupIcon icon={icon} color={color ?? DEFAULT_GROUP_COLOR} size={size} />;
  return (
    <View style={[styles.plain, { width: size, height: size }]}>
      <SwapIcon color={palette.brand} />
    </View>
  );
}

/** One fact of the record: what it is on the left, its value on the right. */
function Fact({ label, value, icon }: { label: string; value: string; icon?: AccountIconKey }) {
  return (
    <View style={styles.fact}>
      <ThemedText variant="caption">{label}</ThemedText>
      <View style={styles.value}>
        {icon ? <AccountIcon name={icon} color={palette.brand} size={16} /> : null}
        <ThemedText variant="rowTitle" numberOfLines={1} style={styles.shrink}>
          {value}
        </ThemedText>
      </View>
    </View>
  );
}

/** One end of a transfer: the account's mark, which way, and its name. */
function Leg({ label, name, icon }: { label: string; name: string; icon?: AccountIconKey }) {
  return (
    <View style={styles.item}>
      <View style={[styles.plain, styles.leg]}>
        <AccountIcon name={icon ?? 'wallet'} color={palette.brand} size={20} />
      </View>
      <View style={styles.itemText}>
        <ThemedText variant="rowDetail">{label}</ThemedText>
        <ThemedText variant="rowTitle" numberOfLines={1}>
          {name}
        </ThemedText>
      </View>
    </View>
  );
}

/** A money record Solms proposes: only its Confirm button saves it. Every state has the same height. */
export function ProposalCard({ proposal: p, onConfirm }: { proposal: SolmsProposal; onConfirm: (id: string) => Promise<void> }) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const state = STATES[p.status];
  const closed = p.status === 'revised' || p.status === 'cancelled';
  const transfer = p.type === 'transfer';
  const { card, stamp, cardStyle, stampStyle } = useStamp(p.status === 'confirmed', saving);

  async function confirm() {
    setSaving(true);
    setError('');
    try {
      await onConfirm(p.id);
    } catch (e) {
      setError(toFormProblem(e).message ?? 'Could not save, please try again.');
    }
    setSaving(false);
  }

  return (
    <Animated.View ref={card} testID={`proposal-${p.status}`} style={[styles.card, p.status === 'confirmed' && styles.confirmed, cardStyle]}>
      <View style={[styles.body, closed && styles.closed]}>
        <View style={styles.top}>
          <TypePill type={transfer ? 'transfer_out' : p.type === 'income' ? 'income' : 'expense'} />
          {state.badge ? <ThemedText style={[styles.badge, { color: state.ink, backgroundColor: state.surface }]}>{state.badge}</ThemedText> : null}
        </View>

        <View style={styles.what}>
          <Mark icon={p.items ? '🧾' : transfer ? undefined : (p.icon ?? '🏷️')} color={p.color} size={44} />
          <View style={styles.shrink}>
            <ThemedText variant="headline" numberOfLines={2}>
              {p.title}
            </ThemedText>
            <ThemedText variant="caption" numberOfLines={1}>
              {p.items ? `${p.items.length} items` : transfer ? 'Between your accounts' : p.category}
            </ThemedText>
          </View>
        </View>

        {p.items ? (
          <View style={styles.items}>
            {p.items.map((item, i) => (
              <View key={i} style={styles.item}>
                <Mark icon={item.icon} color={item.color} size={28} />
                <View style={styles.itemText}>
                  <ThemedText variant="rowTitle" numberOfLines={1}>
                    {item.name}
                  </ThemedText>
                  <ThemedText variant="rowDetail" numberOfLines={1}>
                    {item.category}
                  </ThemedText>
                </View>
                <ThemedText variant="rowTitle">{formatRupiah(item.amount)}</ThemedText>
              </View>
            ))}
          </View>
        ) : null}

        {transfer ? (
          <View style={styles.items}>
            <Leg label="From" name={p.account} icon={p.account_icon} />
            <ThemedText variant="caption" style={styles.down}>
              ↓
            </ThemedText>
            <Leg label="To" name={p.to_account ?? ''} icon={p.to_account_icon} />
          </View>
        ) : null}

        <View style={styles.facts}>
          <Fact label="Date" value={longDate(p.date)} />
          {transfer ? null : <Fact label="Account" value={p.account} icon={p.account_icon} />}
          {p.installment_term ? <Fact label="Installment" value={`${p.installment_term} months`} /> : null}
        </View>

        <View style={styles.total}>
          <ThemedText variant="caption">{p.items ? 'Total' : 'Amount'}</ThemedText>
          <ThemedText style={[styles.amount, { color: AMOUNTS[p.type] }]}>{formatRupiah(p.amount)}</ThemedText>
        </View>
      </View>

      {/* The button's place stays when it is gone, and the line under it is always there. */}
      <View style={styles.action}>
        {p.status === 'pending' ? <Button title="Confirm" small loading={saving} onPress={confirm} style={styles.button} /> : null}
        {state.stamp ? (
          <Animated.View ref={stamp} style={[styles.stamp, { borderColor: state.ink }, stampStyle]}>
            <ThemedText style={[styles.stampText, { color: state.ink }]}>{state.stamp}</ThemedText>
          </Animated.View>
        ) : null}
      </View>
      <ThemedText variant={error ? 'error' : 'caption'} numberOfLines={1} style={styles.note}>
        {error || state.note}
      </ThemedText>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  // The border is there in every state, so confirming moves nothing.
  card: { ...floatingRow, alignSelf: 'flex-start', width: '86%', padding: 12, gap: spacing.sm, borderWidth: 2, borderColor: 'transparent' },
  confirmed: { borderColor: palette.success },
  body: { gap: 12 },
  closed: { opacity: 0.4 },
  // As tall as the pill, with or without a badge.
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.sm, minHeight: 30 },
  badge: { fontSize: 11, lineHeight: 16, paddingHorizontal: spacing.sm, paddingVertical: 2, borderRadius: radius.full, overflow: 'hidden' },
  what: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  shrink: { flexShrink: 1 },
  plain: { alignItems: 'center', justifyContent: 'center', borderRadius: radius.full, backgroundColor: palette.brandTint },
  items: { gap: spacing.sm, padding: spacing.sm, borderRadius: radius.lg, backgroundColor: palette.appRowInset },
  item: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  itemText: { flex: 1 },
  leg: { width: 36, height: 36 },
  // Under the middle of the account marks.
  down: { width: 36, textAlign: 'center' },
  facts: { gap: spacing.xs, paddingTop: 12, borderTopWidth: 1, borderTopColor: palette.appBorder },
  fact: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.md },
  value: { flexDirection: 'row', alignItems: 'center', gap: 6, flexShrink: 1 },
  total: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingTop: spacing.sm, borderTopWidth: 1, borderTopColor: palette.appBorder },
  amount: { fontFamily: fontFamily.headingBold, fontSize: 20, lineHeight: 26 },
  action: { height: 40, alignItems: 'center', justifyContent: 'center' },
  button: { alignSelf: 'stretch' },
  note: { textAlign: 'center' },
  stamp: { paddingHorizontal: 12, borderWidth: 3, borderRadius: radius.md, transform: [{ rotate: '-6deg' }] },
  stampText: { fontSize: 16, lineHeight: 24, letterSpacing: 1.5, fontFamily: fontFamily.headingBold },
});
