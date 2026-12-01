import { fireEvent, render, screen } from '@testing-library/react-native';

import { resetCycle } from '@/lib/cycleStore';
import type { Transaction } from '@/api';
import TransactionsScreen from '@/app/(tabs)/transactions';
import TransactionFiltersScreen from '@/app/transaction-filters';
import { applyFilters, breakdown, NO_FILTERS, totals } from '@/lib/history';
import { resetHistory } from '@/lib/historyStore';

jest.mock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default);
jest.mock('@/auth/provider', () => ({ useAuth: () => ({ me: { household_id: 'h1' }, status: 'ready' }) }));
const mockPush = jest.fn();
jest.mock('expo-router', () => ({
  ...jest.requireActual('expo-router'),
  useRouter: () => ({ push: mockPush, back: jest.fn(), replace: jest.fn(), canGoBack: () => true }),
  usePathname: () => '/transactions',
  useFocusEffect: () => {},
}));
jest.mock('expo-secure-store', () => ({}));
jest.mock('@/lib/dates', () => ({ householdToday: () => Promise.resolve('2026-11-10') }));
jest.mock('@/api', () => ({
  ...jest.requireActual('@/api'),
  getSetting: jest.fn(),
  transactionSpan: jest.fn(),
  listTransactionsBetween: jest.fn(),
  listAccounts: jest.fn(),
  listCategories: jest.fn(),
  listMembers: jest.fn(),
}));
const api = jest.requireMock('@/api') as Record<string, jest.Mock>;

const row = (over: Partial<Transaction>): Transaction => ({
  id: 'x',
  date: '2026-11-05',
  name: 'Lunch',
  description: '',
  amount: 50_000,
  type: 'expense',
  category_id: 'c1',
  category_name: 'Meals',
  category_icon: '🍜',
  group_id: 'g1',
  group_name: 'Food',
  group_icon: '🍽️',
  group_color: '#EEEEEE',
  account_id: 'bank',
  account_name: 'Bank',
  other_account_id: null,
  other_account_name: null,
  created_by: 'u1',
  installment_term: 0,
  flagged: false,
  exclude_from_pnl: false,
  created_via_solms: false,
  receipt_id: '-',
  vendor_name: '',
  ...over,
});

const rows = [
  row({ id: 'a' }),
  row({ id: 'b', name: 'Pay day', type: 'income', amount: 200_000, category_id: 'c2', category_name: 'Salary', group_id: 'g2', group_name: 'Work', flagged: true }),
  row({ id: 'c', name: 'Move', type: 'transfer_out', amount: 10_000, category_id: null, category_name: null, category_icon: null, group_id: null, group_name: null, group_icon: null, group_color: null, other_account_id: 'card', other_account_name: 'Card' }),
  row({ id: 'd', name: 'Hidden one', exclude_from_pnl: true }),
];

beforeEach(() => resetCycle());

beforeEach(() => {
  jest.clearAllMocks();
  resetHistory();
  api.getSetting!.mockResolvedValue({ cycle_start_day: 1 });
  api.transactionSpan!.mockResolvedValue({ first: '2026-10-02', last: '2026-11-05' });
  api.listTransactionsBetween!.mockResolvedValue(rows);
  api.listAccounts!.mockResolvedValue([{ id: 'card', name: 'Card' }]);
  api.listCategories!.mockResolvedValue([]);
  api.listMembers!.mockResolvedValue([{ user_id: 'u1', name: 'alice' }]);
});

describe('history rules', () => {
  it('counts neither transfers nor hidden rows', () => {
    expect(totals(rows)).toEqual({ income: 200_000, expense: 50_000, net: 150_000 });
    expect(breakdown(rows, 'expense')).toMatchObject([{ name: 'Food', total: 50_000, share: 100, categories: [{ name: 'Meals' }] }]);
  });

  it('finds a transfer by either account, and searches', () => {
    expect(applyFilters(rows, { ...NO_FILTERS, accounts: ['card'] }, '').map((t) => t.id)).toEqual(['c']);
    expect(applyFilters(rows, { ...NO_FILTERS, flagged: ['flagged'] }, '').map((t) => t.id)).toEqual(['b']);
    expect(applyFilters(rows, NO_FILTERS, 'salary').map((t) => t.id)).toEqual(['b']);
  });
});

describe('Transactions', () => {
  it('reads the current cycle and opens a day down to its rows', async () => {
    await render(<TransactionsScreen />);
    await fireEvent.press(await screen.findByRole('button', { name: '5 Nov 2026' }));
    expect(api.listTransactionsBetween).toHaveBeenCalledWith('2026-11-01', '2026-11-30');
    expect(screen.getByText('Day 10 of 30')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Food, 5 Nov 2026' }));
    expect(screen.getByText('Lunch')).toBeTruthy();
    expect(screen.getByText('Rp 150.000')).toBeTruthy();
  });

  it('shows the expense view and says when a search matches nothing', async () => {
    await render(<TransactionsScreen />);
    await screen.findByRole('button', { name: '5 Nov 2026' });
    await fireEvent.press(screen.getByRole('tab', { name: 'Expense' }));
    expect(screen.getByText('100.0%')).toBeTruthy();
    await fireEvent.changeText(screen.getByLabelText('Search transactions'), 'zzz');
    expect(screen.getByText('Nothing matches the search and filters.')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Filters' }));
    expect(mockPush).toHaveBeenCalledWith('/transaction-filters');
  });

  it('lists lending after the expenses, without counting it', async () => {
    const lent = row({ id: 'e', name: 'Loan to Bob', type: 'debt_out', amount: 70_000, exclude_from_pnl: true, category_id: null, category_name: null, category_icon: null, group_id: null, group_name: null, group_icon: null, group_color: null });
    api.listTransactionsBetween!.mockResolvedValue([...rows, lent]);
    await render(<TransactionsScreen />);
    await screen.findByRole('button', { name: '5 Nov 2026' });
    await fireEvent.press(screen.getByRole('tab', { name: 'Expense' }));
    expect(screen.getByText('100.0%')).toBeTruthy();
    expect(screen.getByText('Not counted')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Lend & Borrow' }));
    expect(screen.getByText('Loan to Bob')).toBeTruthy();
    await fireEvent.press(screen.getByRole('tab', { name: 'Income' }));
    expect(screen.queryByRole('button', { name: 'Lend & Borrow' })).toBeNull();
  });

  it('the filter page applies a tick and clears it', async () => {
    await render(<TransactionFiltersScreen />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Account' }));
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Account: Card' }));
    expect(screen.getByRole('checkbox', { name: 'Account: Card' }).props.accessibilityState.checked).toBe(true);
    await fireEvent.press(screen.getByRole('button', { name: 'Clear all' }));
    expect(screen.getByRole('checkbox', { name: 'Account: Card' }).props.accessibilityState.checked).toBe(false);
  });
});
