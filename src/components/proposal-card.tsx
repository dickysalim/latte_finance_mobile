import { type Href } from 'expo-router';
import { useState } from 'react';
import { Animated, Pressable, StyleSheet, View } from 'react-native';
import Reanimated from 'react-native-reanimated';

import { reducedMotion } from '@/lib/motion';
import type { Account, SolmsPlan, SolmsProposal } from '@/api';
import type { AccountIconKey } from '@/lib/accountIcons';
import { longDate } from '@/lib/calendar';
import { toFormProblem } from '@/lib/errors';
import { DEFAULT_GROUP_COLOR } from '@/lib/groupStyle';
import { formatRupiah } from '@/lib/money';
import { useRouter } from '@/lib/useRouter';
import { useStamp } from '@/lib/useStamp';
import { colors, floatingRow, fontFamily, palette, radius } from '@/theme';
import { AccountIcon } from './account-icon';
import { Button } from './button';
import { EditBody } from './edit-body';
import { GroupIcon } from './group-icon';
import { ChevronIcon, SwapIcon } from './icons';
import { ThemedText } from './themed-text';

const STATES = {
  pending: { stamp: null, ink: palette.textHint, note: 'Reply to change it' },
  confirmed: { stamp: 'CONFIRMED', ink: palette.success, note: 'Saved to Transactions' },
  revised: { stamp: 'REVISED', ink: palette.textHint, note: 'Not saved' },
  cancelled: { stamp: 'CANCELLED', ink: palette.textHint, note: 'Not saved' },
} as const;

/** A change to a saved record ends in other words. */
const EDIT_STATES = {
  pending: STATES.pending,
  confirmed: { stamp: 'UPDATED', ink: palette.success, note: 'Changed in Transactions' },
  revised: STATES.revised,
  cancelled: { stamp: 'CANCELLED', ink: palette.textHint, note: 'Left as it was' },
} as const;

const AMOUNTS = { expense: palette.error, income: palette.success, transfer: palette.transfer };
const TYPES = { expense: 'Expense', income: 'Income', transfer: 'Transfer' };
const ACCOUNT_TYPES = { bank_account: 'Bank', saving_account: 'Saving', credit_card: 'Credit card' };
/** A card is close to its limit from this much of it used. */
const NEAR = 0.8;

/** "3 Dec" */
const dayMonth = (date: string) => longDate(date).slice(0, -5);

type Where = { status: SolmsProposal['status']; accounts: Account[] | null };

/**
 * One account on a card: who on the left, the money it holds now on the right, never a figure "after". A saving
 * account shows its target, a credit card what is used of its limit and whether this record brings it close or over.
 */
function AccountRow({ label, name, icon, spend = 0, route, status, accounts }: Where & { label: string; name: string; icon?: AccountIconKey; spend?: number; route?: boolean }) {
  const account = accounts?.find((a) => a.name === name);
  const waiting = status === 'pending';
  const done = status === 'confirmed';
  const card = account?.type === 'credit_card';
  const held = account ? (card ? Math.max(0, -account.balance) : account.balance) : null;
  const limit = card ? (account.credit_limit ?? 0) : 0;
  const after = (held ?? 0) + (waiting ? spend : 0);
  const over = !!limit && (waiting || done) && after > limit;
  const near = !!limit && !over && (waiting || done) && after >= limit * NEAR;
  const target = account?.type === 'saving_account' ? (account.target_saving ?? 0) : 0;
  const kind = account ? ACCOUNT_TYPES[account.type] : '';
  const fill = limit ? (held ?? 0) / limit : target ? Math.max(0, held ?? 0) / target : null;
  const tone = over ? palette.error : near ? palette.warning : palette.brand;
  return (
    <View style={styles.row}>
      <View style={styles.rowTop}>
        <View style={[styles.account, route && styles.accountLight]}>
          <AccountIcon name={icon ?? account?.icon ?? 'wallet'} color={route ? palette.brand : palette.onBrand} size={15} />
        </View>
        <View style={styles.grow}>
          <ThemedText style={styles.label}>{label}</ThemedText>
          <ThemedText style={styles.read}>
            {name}
            {kind ? <ThemedText style={styles.label}> · {kind}</ThemedText> : null}
            {route && target ? <ThemedText style={styles.label}> · {Math.round((Math.max(0, held ?? 0) / target) * 100)}% of target</ThemedText> : null}
          </ThemedText>
        </View>
        {held === null ? null : (
          <View style={styles.right}>
            <ThemedText style={styles.label}>{card ? 'Used' : 'Balance'}{done ? ' now' : ''}</ThemedText>
            <ThemedText style={styles.read}>{formatRupiah(held)}</ThemedText>
            {route && limit ? <ThemedText style={styles.label}>limit {formatRupiah(limit)}</ThemedText> : null}
          </View>
        )}
      </View>
      {!route && fill !== null ? (
        <View style={styles.under}>
          <Bar paid={fill} color={tone} />
          {target ? (
            <View style={styles.between}>
              <ThemedText style={styles.label}>{Math.round(fill * 100)}% of target</ThemedText>
              <ThemedText style={styles.label}>{formatRupiah(target)}</ThemedText>
            </View>
          ) : waiting || done ? (
            <ThemedText style={[styles.label, (over || near) && { color: tone, fontFamily: fontFamily.bodySemiBold }]}>
              {over
                ? `${waiting ? 'This goes over the limit by' : 'Over limit by'} ${formatRupiah(after - limit)}`
                : near
                  ? `${formatRupiah(limit - (held ?? 0))} left · ${waiting ? 'This brings it near the limit' : 'Close to limit'}`
                  : `${formatRupiah(limit - after)} left of ${formatRupiah(limit)}`}
            </ThemedText>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

/** `paid` and `now` are shares of the whole; `mark` draws the minimum. */
function Bar({ paid, now = 0, mark, color = palette.brand }: { paid: number; now?: number; mark?: number; color?: string }) {
  const share = (v: number) => `${Math.max(0, Math.min(1, v)) * 100}%` as const;
  return (
    <View style={styles.barBox}>
      <View style={styles.bar}>
        <View style={{ width: share(paid), backgroundColor: color }} />
        <View style={{ width: share(Math.min(now, 1 - Math.min(1, paid))), backgroundColor: colors.latte400 }} />
      </View>
      {mark ? <View style={[styles.mark, { left: share(mark) }]} /> : null}
    </View>
  );
}

/** Two ends of a movement of money, with a swap button between them while a transfer waits, or an arrow. */
function Route({ proposal: p, onSwap, ...where }: Where & { proposal: SolmsProposal; onSwap?: () => void }) {
  return (
    <View style={styles.route}>
      <AccountRow route label="From Account" name={p.account} icon={p.account_icon} {...where} />
      <View style={styles.cut}>
        {onSwap ? (
          <Pressable accessibilityRole="button" accessibilityLabel="Swap accounts" onPress={onSwap} hitSlop={8} style={styles.swap}>
            <View style={styles.turned}>
              <SwapIcon color={palette.brand} size={14} />
            </View>
          </Pressable>
        ) : (
          <View style={[styles.swap, styles.arrow]}>
            <ChevronIcon direction="down" color={palette.brand} size={12} />
          </View>
        )}
      </View>
      <AccountRow route label="To Account" name={p.to_account ?? ''} icon={p.to_account_icon} {...where} />
    </View>
  );
}

function PlanBox({ title, state, tone, children }: { title: string; state: string; tone?: string; children: React.ReactNode }) {
  return (
    <View style={styles.plan}>
      <View style={styles.between}>
        <ThemedText style={styles.read}>{title}</ThemedText>
        <ThemedText style={[styles.state, tone ? { color: tone } : null]}>{state}</ThemedText>
      </View>
      {children}
    </View>
  );
}

function Line({ label, value, tone }: { label: string; value: string; tone?: string }) {
  return (
    <View style={styles.between}>
      <ThemedText style={[styles.label, tone ? { color: tone } : null]}>{label}</ThemedText>
      <ThemedText style={[styles.label, styles.value, tone ? { color: tone } : null]}>{value}</ThemedText>
    </View>
  );
}

/** The recurring cycle, loan term or card statement that confirming settles. */
function Plan({ proposal: p, plan }: { proposal: SolmsProposal; plan: SolmsPlan }) {
  const done = p.status === 'confirmed';
  const counted = p.status === 'pending' || done ? p.amount : 0;
  const late = plan.due < p.date;
  const dueState = late ? `Past due ${dayMonth(plan.due)}` : `Due ${dayMonth(plan.due)}`;
  const lateTone = late ? palette.error : undefined;

  if (p.kind === 'loan') {
    const monthly = plan.monthly!;
    const whole = monthly * plan.terms!;
    const before = monthly * (plan.term! - 1);
    const left = whole - before - counted;
    const last = plan.term === plan.terms;
    const missed = plan.missed ?? 0;
    return (
      <PlanBox
        title={`Term ${plan.term} of ${plan.terms}`}
        state={done ? (last ? 'Loan settled' : 'Term settled') : missed ? `${missed} missed since ${dayMonth(plan.due)}` : dueState}
        tone={done ? palette.success : missed ? palette.error : lateTone}
      >
        <Bar paid={(done ? before + p.amount : before) / whole} now={p.status === 'pending' ? p.amount / whole : 0} color={done && last ? palette.success : palette.brand} />
        <Line label={`${formatRupiah(monthly)} monthly`} value={left <= 0 ? 'Nothing left, last term' : `${formatRupiah(left)} left${done ? '' : ' after this'}`} />
      </PlanBox>
    );
  }

  if (p.kind === 'cc_bill') {
    const bill = plan.bill!;
    const paidAfter = plan.paid! + counted;
    const left = bill - paidAfter;
    const short = plan.minimum! - paidAfter;
    const full = left <= 0;
    return (
      <PlanBox
        title={`Statement ${dayMonth(plan.statement!)}`}
        state={done ? (full ? 'Settled' : short > 0 ? 'Below minimum' : 'Minimum paid') : dueState}
        tone={done ? (full ? palette.success : short > 0 ? palette.error : palette.warning) : lateTone}
      >
        <Bar paid={(done ? paidAfter : plan.paid!) / bill} now={p.status === 'pending' ? p.amount / bill : 0} mark={plan.minimum! / bill} color={done && full ? palette.success : palette.brand} />
        <Line label={done ? 'Paid' : 'Paid so far'} value={`${formatRupiah(done ? paidAfter : plan.paid!)} of ${formatRupiah(bill)}`} />
        <Line label={`Minimum ${formatRupiah(plan.minimum!)}`} value={short > 0 ? `Short ${formatRupiah(short)}` : 'Covered'} tone={short > 0 ? palette.error : undefined} />
        <Line label={done ? 'Still to pay' : 'Left after this'} value={full ? 'Nothing, paid in full' : formatRupiah(left)} />
      </PlanBox>
    );
  }

  const income = p.type === 'income';
  return (
    <PlanBox title={`${plan.month} ${income ? 'income' : 'bill'}`} state={done ? (income ? 'Received' : 'Settled') : dueState} tone={done ? palette.success : lateTone}>
      <Line label={`${plan.varies ? 'Usually about' : 'Usually'} ${formatRupiah(plan.usual ?? 0)}`} value={`Next ${longDate(plan.next!)}`} />
    </PlanBox>
  );
}

type Props = {
  proposal: SolmsProposal;
  /** For what each account holds; null while it is read. */
  accounts: Account[] | null;
  onConfirm: (id: string) => Promise<void>;
  onSwap: (id: string) => Promise<void>;
};

/** A money record Solms proposes: only its Confirm button saves it. */
export function ProposalCard({ proposal: p, accounts, onConfirm, onSwap }: Props) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const edit = p.edit;
  const state = (edit ? EDIT_STATES : STATES)[p.status];
  // A dropped change shows the record as it stays, already greyed.
  const closed = p.status === 'revised' || (p.status === 'cancelled' && !edit);
  const done = p.status === 'confirmed';
  const kind = p.kind ?? (p.items ? 'receipt' : p.type === 'transfer' ? 'transfer' : 'transaction');
  const where = { status: p.status, accounts };
  const { card, stamp, cardStyle, stampStyle } = useStamp(p.status, saving);
  const income = p.type === 'income';

  async function run(action: (id: string) => Promise<void>, failed: string) {
    setSaving(true);
    setError('');
    try {
      await action(p.id);
    } catch (e) {
      setError(toFormProblem(e).message ?? failed);
    }
    setSaving(false);
  }

  const heading = {
    transaction: 'Transaction name',
    transfer: 'Transaction name',
    receipt: 'Vendor',
    recurring: income ? 'Recurring income' : 'Recurring payment',
    loan: 'Loan payment',
    cc_bill: 'Credit card bill',
    edit: 'Change',
  }[kind];
  const meta = [
    kind === 'cc_bill' ? 'Payment' : TYPES[p.type],
    longDate(p.date),
    p.items ? `${p.items.length} items` : '',
    p.installment_term ? `${p.installment_term} × ${formatRupiah(Math.round(p.amount / p.installment_term))}` : '',
  ].filter(Boolean);
  /** What a revision changed lights up for a moment. */
  const lit = (field: NonNullable<typeof p.flagged>[number]) => (p.flagged?.includes(field) && !reducedMotion() ? changedFlash : null);
  const head = (
    <View style={styles.head}>
      <Reanimated.View style={[styles.grow, lit('title')]}>
        <ThemedText style={styles.label}>{heading}</ThemedText>
        <ThemedText style={styles.read}>{p.title}</ThemedText>
      </Reanimated.View>
      <Reanimated.View style={[styles.amountSide, lit('amount')]}>
        <ThemedText style={[styles.read, { color: AMOUNTS[p.type] }]}>
          {p.type === 'transfer' ? '' : income ? '+' : '-'}
          {formatRupiah(p.amount)}
        </ThemedText>
        <ThemedText style={[styles.label, styles.value]}>{meta.join(' · ')}</ThemedText>
      </Reanimated.View>
    </View>
  );
  const description =
    kind === 'transaction' || kind === 'transfer' || kind === 'recurring' ? (
      <View style={styles.description}>
        <ThemedText style={styles.label}>Description</ThemedText>
        <ThemedText style={[styles.plainRead, !p.description && styles.none]}>{p.description || 'None'}</ThemedText>
      </View>
    ) : null;
  const paidFrom = <AccountRow label={income ? 'Into' : 'Paid from'} name={p.account} icon={p.account_icon} spend={income ? -p.amount : p.amount} {...where} />;

  // The accounts a change moves to, with what they hold now.
  const moved = edit ? (['account', 'to_account'] as const).filter((field) => edit.changed.includes(field)) : [];
  const label = (field: 'account' | 'to_account') => (field === 'to_account' ? 'To' : p.type === 'transfer' ? 'From' : income ? 'Into' : 'Paid from');

  return (
    <Animated.View ref={card} testID={`proposal-${p.status}`} style={[styles.card, done && styles.confirmed, cardStyle]}>
      <View style={closed && styles.closed}>
        {edit ? (
          <EditBody
            edit={edit}
            status={p.status}
            accounts={
              moved.length > 0 ? (
                <View style={styles.pair}>
                  {moved.map((field, i) => (
                    <View key={field} style={i > 0 && styles.over}>
                      <AccountRow label={label(field)} name={edit.now[field] ?? ''} icon={edit.now[`${field}_icon`]} status="revised" accounts={accounts} />
                    </View>
                  ))}
                </View>
              ) : null
            }
          />
        ) : kind === 'transfer' ? (
          <>
            <Route proposal={p} onSwap={p.status === 'pending' ? () => void run(onSwap, 'Could not swap, please try again.') : undefined} {...where} />
            <View style={styles.below}>
              {head}
              {description}
            </View>
          </>
        ) : (
          <>
            {head}
            {description}
            {kind === 'cc_bill' ? (
              <View style={styles.below}>
                <Route proposal={p} {...where} />
              </View>
            ) : (
              <View style={styles.pair}>
                {kind === 'receipt' ? null : (
                  <Reanimated.View style={[styles.row, styles.divided, lit('category')]}>
                    <View style={styles.rowTop}>
                      <GroupIcon icon={p.icon ?? '🏷️'} color={p.color ?? DEFAULT_GROUP_COLOR} size={28} />
                      <View style={styles.grow}>
                        <ThemedText style={styles.label}>Category</ThemedText>
                        <ThemedText style={styles.read}>
                          {p.category ?? 'Unknown'}
                          {p.group ? <ThemedText style={styles.label}> · {p.group}</ThemedText> : null}
                        </ThemedText>
                      </View>
                    </View>
                  </Reanimated.View>
                )}
                <Reanimated.View style={lit('account')}>{paidFrom}</Reanimated.View>
              </View>
            )}
            {p.items ? (
              <View style={[styles.pair, styles.items]}>
                {p.items.map((item, i) => (
                  <View key={i} style={[styles.item, i > 0 && styles.over]}>
                    <GroupIcon icon={item.icon ?? '🏷️'} color={item.color ?? DEFAULT_GROUP_COLOR} size={24} />
                    <View style={styles.grow}>
                      <ThemedText style={styles.read}>{item.name}</ThemedText>
                      <ThemedText style={styles.label}>{[item.category, item.description || item.group].filter(Boolean).join(' · ')}</ThemedText>
                    </View>
                    <ThemedText style={styles.plainRead}>{formatRupiah(item.amount)}</ThemedText>
                  </View>
                ))}
              </View>
            ) : null}
          </>
        )}
        {p.plan ? <Plan proposal={p} plan={p.plan} /> : null}
      </View>

      <View style={styles.foot}>
        {edit?.receipt_id && !error ? (
          <View style={styles.grow}>
            <ThemedText style={styles.label}>Receipt ID</ThemedText>
            <ThemedText style={[styles.label, styles.value, styles.left]}>{edit.receipt_id}</ThemedText>
          </View>
        ) : kind === 'receipt' && !error ? (
          <Pressable
            disabled={!done || !p.receipt_id}
            accessibilityRole={done ? 'button' : undefined}
            accessibilityLabel={done ? 'Open receipt' : undefined}
            onPress={() => router.push(`/manage/receipt-transactions?id=${encodeURIComponent(p.receipt_id!)}` as Href)}
            style={styles.grow}
          >
            <ThemedText style={styles.label}>Receipt ID</ThemedText>
            <ThemedText style={[styles.label, styles.value, done && styles.link, closed && styles.none]}>{closed || !p.receipt_id ? 'None' : `${p.receipt_id}${done ? ' ›' : ''}`}</ThemedText>
          </Pressable>
        ) : (
          <ThemedText style={[styles.label, styles.grow, !!error && styles.failed]}>{error || state.note}</ThemedText>
        )}
        {p.status === 'pending' ? <Button title="Confirm" small loading={saving} onPress={() => void run(onConfirm, 'Could not save, please try again.')} style={styles.button} /> : null}
        {state.stamp ? (
          <Animated.View ref={stamp} style={[styles.stamp, { borderColor: state.ink }, stampStyle]}>
            <ThemedText style={[styles.stampText, { color: state.ink }]}>{state.stamp}</ThemedText>
          </Animated.View>
        ) : null}
      </View>
    </Animated.View>
  );
}

/** A changed value holds its highlight, then lets it go. */
const changedFlash = {
  animationName: { '0%': { backgroundColor: '#FDE68A' }, '45%': { backgroundColor: '#FDE68A' }, '100%': { backgroundColor: 'transparent' } },
  animationDuration: '1800ms',
  animationTimingFunction: 'ease-out',
} as object;

const styles = StyleSheet.create({
  // The border is there in every state, so confirming moves nothing.
  card: { ...floatingRow, borderRadius: 18, alignSelf: 'stretch', paddingTop: 13, paddingHorizontal: 12, paddingBottom: 6, borderWidth: 2, borderColor: 'transparent' },
  confirmed: { borderColor: palette.success },
  closed: { opacity: 0.42 },
  // Two sizes on a card: 11 for labels and notes, 13 for everything read. Nothing is larger than a chat bubble.
  label: { fontFamily: fontFamily.body, fontSize: 11, lineHeight: 14, color: palette.textHint },
  read: { fontFamily: fontFamily.bodySemiBold, fontSize: 13, lineHeight: 18, color: palette.textHeading, fontVariant: ['tabular-nums'] },
  plainRead: { fontFamily: fontFamily.body, fontSize: 13, lineHeight: 18, color: palette.textHeading, flexShrink: 1, fontVariant: ['tabular-nums'] },
  value: { textAlign: 'right', flexShrink: 1 },
  none: { color: colors.latte400 },
  grow: { flex: 1, minWidth: 0 },
  right: { alignItems: 'flex-end' },
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  head: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 },
  amountSide: { alignItems: 'flex-end', maxWidth: '62%' },
  description: { flexDirection: 'row', alignItems: 'baseline', gap: 8, marginTop: 4 },
  below: { marginTop: 10 },
  pair: { marginTop: 9, borderRadius: 12, borderWidth: 1, borderColor: palette.border, backgroundColor: colors.latte50 },
  row: { paddingVertical: 7, paddingHorizontal: 10 },
  divided: { borderBottomWidth: 1, borderBottomColor: palette.border },
  rowTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  account: { width: 28, height: 28, alignItems: 'center', justifyContent: 'center', borderRadius: radius.full, backgroundColor: palette.brand },
  accountLight: { backgroundColor: palette.border },
  under: { marginLeft: 38 },
  barBox: { marginTop: 6, marginBottom: 3 },
  bar: { flexDirection: 'row', height: 5, borderRadius: radius.full, overflow: 'hidden', backgroundColor: palette.border },
  mark: { position: 'absolute', top: -3, bottom: -3, width: 2, backgroundColor: palette.textHeading },
  route: { borderRadius: 12, borderWidth: 1, borderColor: palette.border },
  cut: { height: 1, marginLeft: 48, marginRight: 10, marginVertical: 3, backgroundColor: palette.border, zIndex: 1 },
  swap: { position: 'absolute', right: 30, top: -12, width: 24, height: 24, alignItems: 'center', justifyContent: 'center', borderRadius: radius.full, borderWidth: 1, borderColor: colors.latte300, backgroundColor: palette.surface },
  arrow: { right: 32, top: -10, width: 20, height: 20 },
  turned: { transform: [{ rotate: '90deg' }] },
  plan: { marginTop: 7, paddingVertical: 7, paddingHorizontal: 10, borderRadius: 12, borderWidth: 1, borderColor: palette.border, gap: 1 },
  state: { fontFamily: fontFamily.bodySemiBold, fontSize: 11, lineHeight: 14, color: palette.textMuted },
  items: { marginTop: 8, paddingHorizontal: 10, paddingVertical: 2 },
  item: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, paddingVertical: 4 },
  over: { borderTopWidth: 1, borderTopColor: palette.border },
  foot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginTop: 8, paddingTop: 7, minHeight: 40, borderTopWidth: 1, borderTopColor: colors.latte100 },
  left: { textAlign: 'left' },
  link: { textAlign: 'left', color: palette.transfer },
  failed: { color: palette.error },
  button: { minHeight: 32, paddingHorizontal: 20 },
  stamp: { height: 24, justifyContent: 'center', paddingHorizontal: 9, marginRight: 4, borderWidth: 2.5, borderRadius: 8, transform: [{ rotate: '-5deg' }] },
  // The space after the last letter is matched on the left, so the word sits centred.
  stampText: { fontFamily: fontFamily.bodySemiBold, fontSize: 11, lineHeight: 14, letterSpacing: 1.1, paddingLeft: 1.1, textAlign: 'center' },
});
