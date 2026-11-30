import type { Transaction } from '@/api';

export type Kind = 'expense' | 'income' | 'transfer' | 'adjustment' | 'debt';

/** An empty list means "all". */
export type Filters = {
  accounts: string[];
  types: Kind[];
  groups: string[];
  categories: string[];
  flagged: ('flagged' | 'unflagged')[];
  createdBy: string[];
};

export const NO_FILTERS: Filters = { accounts: [], types: [], groups: [], categories: [], flagged: [], createdBy: [] };

export const KINDS: { value: Kind; label: string }[] = [
  { value: 'expense', label: 'Expense' },
  { value: 'income', label: 'Income' },
  { value: 'transfer', label: 'Transfer' },
  { value: 'adjustment', label: 'Adjustment' },
  { value: 'debt', label: 'Lend & Borrow' },
];

export function kindOf(t: Transaction): Kind {
  if (t.type === 'expense' || t.type === 'income') return t.type;
  if (t.type === 'transfer_in' || t.type === 'transfer_out') return 'transfer';
  return t.type === 'adjust_up' || t.type === 'adjust_down' ? 'adjustment' : 'debt';
}

export const isMoneyIn = (t: Transaction) => t.type === 'income' || t.type === 'adjust_up' || t.type === 'debt_in';

/** Which side of profit and loss a row counts on. Transfers, lend and borrow, and excluded rows count on neither. */
export function pnlSide(t: Transaction): 'expense' | 'income' | null {
  if (t.exclude_from_pnl) return null;
  if (t.type === 'expense' || t.type === 'adjust_down') return 'expense';
  return t.type === 'income' || t.type === 'adjust_up' ? 'income' : null;
}

export const filterCount = (f: Filters) => Object.values(f).reduce((n, list) => n + list.length, 0);

export function applyFilters(rows: Transaction[], f: Filters, search: string): Transaction[] {
  const has = <T>(list: T[], value: T | null) => list.length === 0 || (value !== null && list.includes(value));
  const q = search.trim().toLowerCase();
  return rows.filter(
    (t) =>
      // A transfer belongs to both of its accounts.
      (has(f.accounts, t.account_id) || (!!t.other_account_id && f.accounts.includes(t.other_account_id))) &&
      has(f.types, kindOf(t)) &&
      has(f.groups, t.group_id) &&
      has(f.categories, t.category_id) &&
      has(f.flagged, t.flagged ? 'flagged' : 'unflagged') &&
      has(f.createdBy, t.created_by) &&
      (!q || [t.name, t.description, t.category_name, t.group_name, t.account_name, t.other_account_name].filter(Boolean).join(' ').toLowerCase().includes(q)),
  );
}

const cents = (rows: Transaction[], side: 'expense' | 'income') =>
  rows.reduce((sum, t) => sum + (pnlSide(t) === side ? Math.round(t.amount * 100) : 0), 0);

export function totals(rows: Transaction[]) {
  const income = cents(rows, 'income');
  const expense = cents(rows, 'expense');
  return { income: income / 100, expense: expense / 100, net: (income - expense) / 100 };
}

export type Group = { key: string; name: string; icon: string | null; color: string | null; rows: Transaction[] };

const LABEL: Record<Kind, string> = { expense: 'Uncategorized', income: 'Uncategorized', transfer: 'Transfer', adjustment: 'Adjustment', debt: 'Lend & Borrow' };

function collect(rows: Transaction[], of: (t: Transaction) => Omit<Group, 'rows'>): Group[] {
  const found = new Map<string, Group>();
  for (const t of rows) {
    const head = of(t);
    const group = found.get(head.key) ?? { ...head, rows: [] };
    group.rows.push(t);
    found.set(head.key, group);
  }
  return [...found.values()];
}

export const byGroup = (rows: Transaction[]) =>
  collect(rows, (t) =>
    t.group_id
      ? { key: t.group_id, name: t.group_name!, icon: t.group_icon, color: t.group_color }
      : { key: LABEL[kindOf(t)], name: LABEL[kindOf(t)], icon: null, color: null },
  );

export const byCategory = (rows: Transaction[]) =>
  collect(rows, (t) => ({ key: t.category_id || 'none', name: t.category_name ?? LABEL[kindOf(t)], icon: t.category_icon, color: t.group_color }));

/** Days, newest first; the rows arrive in that order already. */
export const byDay = (rows: Transaction[]) => collect(rows, (t) => ({ key: t.date, name: t.date, icon: null, color: null }));

/** One side of profit and loss as groups, the biggest first, with each one's share. */
export function breakdown(rows: Transaction[], side: 'expense' | 'income') {
  const counted = rows.filter((t) => pnlSide(t) === side);
  const all = cents(counted, side);
  const sized = (g: Group) => ({ ...g, total: cents(g.rows, side) / 100, share: all ? (cents(g.rows, side) / all) * 100 : 0 });
  const biggest = (groups: Group[]) => groups.map(sized).sort((a, b) => b.total - a.total);
  return biggest(byGroup(counted)).map((g) => ({ ...g, categories: biggest(byCategory(g.rows)) }));
}
