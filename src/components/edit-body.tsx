import { Fragment, type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { SolmsEdit, SolmsLine, SolmsProposal, SolmsVersion } from '@/api';
import { longDate } from '@/lib/calendar';
import { DEFAULT_GROUP_COLOR } from '@/lib/groupStyle';
import { formatRupiah } from '@/lib/money';
import { colors, fontFamily, palette, radius } from '@/theme';
import { AccountIcon } from './account-icon';
import { Collapse } from './collapse';
import { GroupIcon } from './group-icon';
import { ChevronIcon } from './icons';
import { ThemedText } from './themed-text';

const AMOUNTS = { expense: palette.error, income: palette.success, transfer: palette.transfer };
const SIGN = { expense: '-', income: '+', transfer: '' };
const REFS = { recurring: 'Recurring', loan: 'Loan payment', cc_bill: 'Card bill' };

/** Words that are marked when the change touches them. */
function Mark({ on, children }: { on: boolean; children: ReactNode }) {
  // A plain Text takes the look of the words around it.
  return <Text style={on ? styles.marked : undefined}>{children}</Text>;
}

/** The items of a receipt that the change touches, as they are or as they become. */
function lineText({ before, after }: SolmsLine, becomes: boolean) {
  if (!becomes) return before ? `${before.name} · ${formatRupiah(before.amount)}` : null;
  if (!after) return <Mark on><Text style={styles.out}>{`${before!.name} ${formatRupiah(before!.amount)}`}</Text> removed</Mark>;
  if (!before) return <Mark on>{`+ ${after.name} ${formatRupiah(after.amount)} · ${after.category}`}</Mark>;
  return (
    <>
      <Mark on={before.name !== after.name}>{after.name}</Mark>
      {before.category !== after.category ? <> · <Mark on>{after.category}</Mark></> : null}
      {' · '}
      <Mark on={before.amount !== after.amount}>{formatRupiah(after.amount)}</Mark>
    </>
  );
}

/** The record on one side of the change. `marks` names what is highlighted. */
function Side({ edit, side, label, marks, becomes }: { edit: SolmsEdit; side: SolmsVersion; label: string; marks: string[]; becomes: boolean }) {
  const has = (field: string) => marks.includes(field);
  const transfer = side.type === 'transfer';
  const receipt = side.item_count !== undefined;
  const parts: ReactNode[] = [];
  if (transfer)
    parts.push(
      <>
        <Mark on={has('account')}>{side.account}</Mark> to <Mark on={has('to_account')}>{side.to_account}</Mark>
      </>,
    );
  else {
    if (receipt) parts.push(<Mark on={has('item_count')}>{`${side.item_count} items`}</Mark>);
    else parts.push(<Mark on={has('category')}>{side.category}</Mark>);
    parts.push(<Mark on={has('account')}>{side.account}</Mark>);
  }
  // The year only matters when the change moves to another one.
  const sameYear = edit.was.date.slice(0, 4) === edit.now.date.slice(0, 4);
  parts.push(<Mark on={has('date')}>{sameYear ? longDate(side.date).slice(0, -5) : longDate(side.date)}</Mark>);
  if (has('installment_term') || side.installment_term) parts.push(<Mark on={has('installment_term')}>{side.installment_term ? `${side.installment_term} months` : 'Paid in full'}</Mark>);
  const lines = (edit.lines ?? []).map((line) => lineText(line, becomes)).filter(Boolean);
  return (
    <>
      <ThemedText style={styles.label}>
        {label}
        {edit.ref ? ` · ${REFS[edit.ref]}` : ''}
      </ThemedText>
      <View style={styles.who}>
        {side.icon && !receipt ? (
          <GroupIcon icon={side.icon} color={side.color ?? DEFAULT_GROUP_COLOR} size={28} />
        ) : (
          <View style={styles.account}>
            <AccountIcon name={side.account_icon ?? 'wallet'} color={palette.onBrand} size={15} />
          </View>
        )}
        <View style={styles.grow}>
          <ThemedText style={styles.read}>
            <Mark on={has('title')}>{side.title}</Mark>
          </ThemedText>
          <ThemedText style={styles.label}>
            {parts.map((part, i) => (
              <Fragment key={i}>
                {i > 0 ? ' · ' : ''}
                {part}
              </Fragment>
            ))}
          </ThemedText>
        </View>
        <ThemedText style={[styles.read, { color: AMOUNTS[side.type] }]}>
          <Mark on={has('amount')}>
            {SIGN[side.type]}
            {formatRupiah(side.amount)}
          </Mark>
        </ThemedText>
      </View>
      {lines.length > 0 || has('description') ? (
        <View style={styles.more}>
          {lines.map((line, i) => (
            <ThemedText key={i} style={styles.label}>
              {line}
            </ThemedText>
          ))}
          {has('description') ? (
            <ThemedText style={styles.label}>
              <Mark on>{side.description || 'No description'}</Mark>
            </ThemedText>
          ) : null}
        </View>
      ) : null}
    </>
  );
}

/**
 * A change to a saved record: as it is above, as it becomes below. Saved, what it was folds away and the marks go;
 * dropped, only the record as it stays is left. `accounts` are the rows of the accounts the change moves to.
 */
export function EditBody({ edit, status, accounts }: { edit: SolmsEdit; status: SolmsProposal['status']; accounts: ReactNode }) {
  const saved = status === 'confirmed';
  if (status === 'cancelled')
    return (
      <View style={[styles.side, styles.old]}>
        <View style={styles.faded}>
          <Side edit={edit} side={edit.was} label="Unchanged" marks={[]} becomes={false} />
        </View>
      </View>
    );
  return (
    <>
      <Collapse open={!saved}>
        {() => (
          <View style={[styles.side, styles.old]}>
            <View style={styles.faded}>
              <Side edit={edit} side={edit.was} label="Now" marks={[]} becomes={false} />
            </View>
          </View>
        )}
      </Collapse>
      {/* Outside the part that folds, which would cut it. */}
      {saved ? null : (
        <View style={styles.turn}>
          <View style={styles.arrow}>
            <ChevronIcon direction="down" color={palette.brand} size={12} />
          </View>
        </View>
      )}
      <View style={[styles.side, styles.new, saved && styles.settled, status === 'revised' && styles.dashed]}>
        <Side edit={edit} side={edit.now} label={saved ? 'Updated' : 'Becomes'} marks={saved ? [] : edit.changed} becomes />
      </View>
      {accounts}
    </>
  );
}

const styles = StyleSheet.create({
  side: { paddingVertical: 7, paddingHorizontal: 10, borderRadius: 12, borderWidth: 1.5 },
  old: { borderColor: palette.border, borderStyle: 'dashed', backgroundColor: palette.background },
  faded: { opacity: 0.5 },
  new: { borderColor: palette.brand },
  settled: { borderColor: palette.border },
  dashed: { borderStyle: 'dashed' },
  // The arrow sits on both edges; the sides are 4 apart.
  turn: { height: 4, alignItems: 'center', justifyContent: 'center', zIndex: 1 },
  arrow: { width: 22, height: 22, alignItems: 'center', justifyContent: 'center', borderRadius: radius.full, borderWidth: 1, borderColor: colors.latte300, backgroundColor: palette.surface },
  who: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 2 },
  account: { width: 28, height: 28, alignItems: 'center', justifyContent: 'center', borderRadius: radius.full, backgroundColor: palette.brand },
  grow: { flex: 1, minWidth: 0 },
  more: { marginTop: 3, marginLeft: 38 },
  label: { fontFamily: fontFamily.body, fontSize: 11, lineHeight: 14, color: palette.textHint },
  read: { fontFamily: fontFamily.bodySemiBold, fontSize: 13, lineHeight: 18, color: palette.textHeading, fontVariant: ['tabular-nums'] },
  marked: { backgroundColor: colors.amber200, borderRadius: 4 },
  out: { textDecorationLine: 'line-through' },
});
