import type { Transaction } from '@/api';

/** The sums and sections of Home's transaction list. Sums are made in cents, so float leftovers do not build up. */

export type Side = 'income' | 'expense';

const MONEY_IN = new Set<Transaction['type']>(['income', 'adjust_up', 'debt_in']);
export const moneyIn = (t: Transaction) => MONEY_IN.has(t.type);
export const isTransfer = (t: Transaction) => t.type === 'transfer_out' || t.type === 'transfer_in';
const isDebt = (t: Transaction) => t.type === 'debt_in' || t.type === 'debt_out';

/** Which side of profit and loss a transaction counts on, if any. */
export const side = (t: Transaction): Side | null => (t.exclude_from_pnl || isTransfer(t) ? null : moneyIn(t) ? 'income' : 'expense');

const cents = (amount: number) => Math.round(amount * 100);
export const total = (rows: Transaction[]) => rows.reduce((sum, t) => sum + cents(t.amount), 0) / 100;
export const totalOf = (rows: Transaction[], of: Side) => total(rows.filter((t) => side(t) === of));

/** The lines above the list. `change` is what the balance card says the cycle did. */
export function cycleSummary(rows: Transaction[], change: number) {
  const income = totalOf(rows, 'income');
  const expense = totalOf(rows, 'expense');
  return { income, expense, notCounted: (cents(change) - cents(income) + cents(expense)) / 100, change };
}

/** What a transaction without a category is called. */
const kindName = (t: Transaction) => (isTransfer(t) ? 'Transfer' : t.type === 'income' || t.type === 'expense' ? 'Uncategorized' : isDebt(t) ? 'Lend & Borrow' : 'Adjustment');
export const categoryName = (t: Transaction) => (isTransfer(t) ? 'Transfer' : (t.category_name ?? kindName(t)));

export type Section = { key: string; name: string; icon: string | null; color: string | null; rows: Transaction[] };

function collect(rows: Transaction[], of: (t: Transaction) => Omit<Section, 'rows'>): Section[] {
  const found = new Map<string, Section>();
  for (const t of rows) {
    const mark = of(t);
    const section = found.get(mark.key) ?? { ...mark, rows: [] };
    section.rows.push(t);
    found.set(mark.key, section);
  }
  return [...found.values()];
}

export const byDay = (rows: Transaction[]) => collect(rows, (t) => ({ key: t.date, name: t.date, icon: null, color: null }));
export const byGroup = (rows: Transaction[]) =>
  collect(rows, (t) => (t.group_name ? { key: t.group_id ?? t.group_name, name: t.group_name, icon: t.group_icon, color: t.group_color } : { key: kindName(t), name: kindName(t), icon: null, color: null }));
export const byCategory = (rows: Transaction[]) =>
  collect(rows, (t) => (t.category_name ? { key: t.category_id ?? t.category_name, name: t.category_name, icon: t.category_icon, color: t.group_color } : { key: kindName(t), name: kindName(t), icon: null, color: null }));

/** Biggest first, each with its sum on the side asked about. */
export const ranked = (sections: Section[], of: Side) => sections.map((s) => ({ ...s, sum: totalOf(s.rows, of) })).sort((a, b) => b.sum - a.sum || a.name.localeCompare(b.name));

/** Lend and borrow money that moved the balances but is neither income nor expense. */
export const uncountedDebts = (rows: Transaction[], of: Side) => rows.filter((t) => isDebt(t) && !side(t) && moneyIn(t) === (of === 'income'));
