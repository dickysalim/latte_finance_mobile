import { act, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react-native';

import { resetCycle } from '@/lib/cycleStore';
import { accountsChanged, ApiError } from '@/api';
import HomeScreen from '@/app/(tabs)/index';
import NewTransactionScreen from '@/app/transaction-new';
import ConfigScreen from '@/app/(tabs)/config';
import AccountsScreen from '@/app/(tabs)/accounts';
import NewAccountScreen from '@/app/account-new';
import EditAccountScreen from '@/app/account-edit';
import AdjustBalanceScreen from '@/app/account-adjust';
import SolmsChatScreen from '@/app/solms-chat';
import { Dialogue } from '@/components/king-sol/dialogue';
import * as sound from '@/lib/sound';
import { useKingSol, type KingSolState } from '@/lib/useKingSol';
import PasswordScreen from '@/app/manage/password';
import DeleteAccountScreen from '@/app/manage/delete-account';
import ProfileScreen from '@/app/manage/profile';
import SettingsScreen from '@/app/manage/settings';
import LoginScreen from '@/app/login';
import SignupScreen from '@/app/signup';
import CategoriesScreen from '@/app/manage/categories';
import NewCategoryScreen from '@/app/manage/category-new';
import EditCategoryScreen from '@/app/manage/category-edit';
import EditGroupScreen from '@/app/manage/group-edit';
import TransactionScreen from '@/app/transaction-detail';
import BudgetTransactionsScreen from '@/app/manage/budget-transactions';

const mockReload = jest.fn();
const mockSignOut = jest.fn();
let mockMe: unknown = null;

jest.mock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default);
jest.mock('@/auth/provider', () => ({
  useAuth: () => ({ me: mockMe, reload: mockReload, signOut: mockSignOut, status: 'ready' }),
}));
const mockPush = jest.fn();
const mockBack = jest.fn();
const mockDismiss = jest.fn();
const mockReplace = jest.fn();
let mockHistory = true;
let mockPath = '/';
let mockParams: Record<string, string> = {};
jest.mock('expo-router', () => ({
  ...jest.requireActual('expo-router'),
  useRouter: () => ({ canDismiss: () => true, dismiss: mockDismiss, push: mockPush, back: mockBack, replace: mockReplace, canGoBack: () => mockHistory }),
  usePathname: () => mockPath,
  useLocalSearchParams: () => mockParams,
  useFocusEffect: () => {},
  // There is no navigator around a screen drawn on its own.
  useNavigation: () => ({ dispatch: jest.fn() }),
  usePreventRemove: () => {},
}));
jest.mock('expo-secure-store', () => ({}));
let mockKeyboard = false;
jest.mock('@/lib/useKeyboardOpen', () => ({ useKeyboardOpen: () => mockKeyboard }));
jest.mock('@/api', () => {
  const actual = jest.requireActual('@/api');
  return { ...actual, listBalanceChanges: jest.fn(), listRecurring: jest.fn(), listLoans: jest.fn(), listCardBills: jest.fn(), listBudgets: jest.fn(), budgetHistory: jest.fn(), listTransactionsBetween: jest.fn(), updateTransaction: jest.fn(), deleteTransaction: jest.fn(), getTransaction: jest.fn(), listMembers: jest.fn(), listTransactions: jest.fn(), createTransaction: jest.fn(), createTransfer: jest.fn(), loadHomeMetric: jest.fn(), saveHomeMetric: jest.fn(), login: jest.fn(), googleLogin: jest.fn(), resendVerification: jest.fn(), signUp: jest.fn(), listAccounts: jest.fn(), createAccount: jest.fn(), updateAccount: jest.fn(), adjustBalance: jest.fn(), deleteAccount: jest.fn(), listCategories: jest.fn(), createGroup: jest.fn(), createCategory: jest.fn(), updateGroup: jest.fn(), updateCategory: jest.fn(), deleteCategory: jest.fn(), deleteGroup: jest.fn(), getSetting: jest.fn(), updateSetting: jest.fn(), updateProfile: jest.fn(), updateHousehold: jest.fn(), changePassword: jest.fn(), deactivateAccount: jest.fn(), askSolms: jest.fn(), greetSolms: jest.fn(), solmsHistory: jest.fn(), solmsPhoto: jest.fn(), uploadSolmsPhoto: jest.fn(), confirmProposal: jest.fn(), cancelProposal: jest.fn(), swapProposal: jest.fn() };
});
let mockPhoto: string | null = null;
let mockNight = false;
jest.mock('@/lib/night', () => ({ isNight: () => mockNight }));
jest.mock('@/lib/pickPhoto', () => ({ pickPhoto: async () => mockPhoto }));

const api = jest.requireMock('@/api') as { listBalanceChanges: jest.Mock; listRecurring: jest.Mock; listLoans: jest.Mock; listCardBills: jest.Mock; listBudgets: jest.Mock; budgetHistory: jest.Mock; listTransactionsBetween: jest.Mock; updateTransaction: jest.Mock; deleteTransaction: jest.Mock; getTransaction: jest.Mock; listMembers: jest.Mock; listTransactions: jest.Mock; createTransaction: jest.Mock; createTransfer: jest.Mock; loadHomeMetric: jest.Mock; saveHomeMetric: jest.Mock; login: jest.Mock; resendVerification: jest.Mock; signUp: jest.Mock; listAccounts: jest.Mock; createAccount: jest.Mock; updateAccount: jest.Mock; adjustBalance: jest.Mock; deleteAccount: jest.Mock; listCategories: jest.Mock; createGroup: jest.Mock; createCategory: jest.Mock; updateGroup: jest.Mock; updateCategory: jest.Mock; deleteCategory: jest.Mock; deleteGroup: jest.Mock; getSetting: jest.Mock; updateSetting: jest.Mock; updateProfile: jest.Mock; updateHousehold: jest.Mock; changePassword: jest.Mock; deactivateAccount: jest.Mock; askSolms: jest.Mock; greetSolms: jest.Mock; solmsHistory: jest.Mock; solmsPhoto: jest.Mock; uploadSolmsPhoto: jest.Mock; confirmProposal: jest.Mock; cancelProposal: jest.Mock; swapProposal: jest.Mock };

beforeEach(() => resetCycle());

beforeEach(() => {
  jest.clearAllMocks();
  mockMe = null;
  mockParams = {};
  mockKeyboard = false;
  api.loadHomeMetric.mockResolvedValue('net_balance');
  api.greetSolms.mockRejectedValue(new Error('no greeting'));
  api.listAccounts.mockResolvedValue([]);
  api.listRecurring.mockResolvedValue([]);
  api.listLoans.mockResolvedValue([]);
  api.listCardBills.mockResolvedValue([]);
  api.listBudgets.mockResolvedValue([]);
  api.listTransactionsBetween.mockResolvedValue([]);
  api.listAccounts.mockResolvedValue([]);
  api.listTransactions.mockResolvedValue([]);
  api.listRecurring.mockResolvedValue([]);
  api.listBalanceChanges.mockResolvedValue([]);
  api.listLoans.mockResolvedValue([]);
  api.listCardBills.mockResolvedValue([]);
  api.listBudgets.mockResolvedValue([]);
  api.getSetting.mockResolvedValue({ cycle_start_day: 1, timezone: 'Asia/Jakarta' });
});

describe('Keyboard', () => {
  it('hides the footer button while the keyboard is up, and keeps the form', async () => {
    mockKeyboard = true;
    await render(<NewAccountScreen />);
    expect(screen.getByLabelText('Name')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Add Account' })).toBeNull();
  });

  it('hides the footer button as soon as a field takes focus, before any keyboard event', async () => {
    await render(<NewAccountScreen />);
    await fireEvent(screen.getByLabelText('Name'), 'focus');
    expect(screen.queryByRole('button', { name: 'Add Account' })).toBeNull();
    await fireEvent(screen.getByLabelText('Name'), 'blur');
    expect(await screen.findByRole('button', { name: 'Add Account' })).toBeTruthy();
  });
});

const account = (type: string, balance: number) => ({ id: type, name: type, type, balance, is_active: true });
/** Bank 50.000.000, card owes 1.750.000, savings 10.000.000. */
const homeAccounts = [account('bank_account', 50_000_000), account('credit_card', -1_750_000), account('saving_account', 10_000_000)];

/** A day in the month `monthsAgo` before this one; with cycles starting on day 1, a month is a cycle. */
const dayIn = (monthsAgo: number) => {
  const [year, month] = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date()).split('-').map(Number);
  const d = new Date(year!, month! - 1 - monthsAgo, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`;
};
const homeChanges = () => [
  { date: dayIn(1), saving: false, change: 2_720_000 },
  { date: dayIn(0), saving: false, change: 3_120_000 },
];

describe('Home', () => {
  beforeEach(() => api.listAccounts.mockResolvedValue(homeAccounts));

  it('switches between Net Balance and Net Worth and remembers the choice', async () => {
    mockMe = { name: 'alice', household_owner_name: 'alice' };
    await render(<HomeScreen />);
    await fireEvent.press(screen.getByRole('button', { name: 'Switch to Net Worth' }));
    // The old face flips out before the new one comes in.
    expect(await screen.findByText('Rp 58.250.000')).toBeTruthy();
    expect(screen.getByText('Net Worth')).toBeTruthy();
    expect(api.saveHomeMetric).toHaveBeenCalledWith('net_worth');
    await fireEvent.press(screen.getByRole('button', { name: 'Switch to Net Balance' }));
    expect(await screen.findByText('Rp 48.250.000')).toBeTruthy();
  });

  it('opens on the one picked last', async () => {
    api.loadHomeMetric.mockResolvedValue('net_worth');
    mockMe = { name: 'alice', household_owner_name: 'alice' };
    await render(<HomeScreen />);
    expect(await screen.findByText('Rp 58.250.000')).toBeTruthy();
  });
  it('shows no household name, the bell, the net balance with its change and an empty list, and no greeting', async () => {
    mockMe = { name: 'anne-marie de vries', household_owner_name: 'alice smith' };
    api.listBalanceChanges.mockResolvedValue(homeChanges());
    await render(<HomeScreen />);
    expect(screen.queryByText(/^Good (morning|afternoon|evening)/)).toBeNull();
    expect(screen.getByLabelText('Notifications')).toBeTruthy();
    expect(screen.queryByText("Alice Smith's household")).toBeNull();
    expect(screen.getByText('Net Balance')).toBeTruthy();
    expect(screen.getByText('Rp 48.250.000')).toBeTruthy();
    expect(await screen.findByText('▲ +Rp 3.120.000')).toBeTruthy();
    expect(screen.getByText('compared to last month')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'See all Transactions' })).toBeTruthy();
    expect(await screen.findByText('No transactions in this cycle.')).toBeTruthy();
  });

  it('the eye hides and shows the balance', async () => {
    mockMe = { name: 'alice', household_owner_name: 'alice' };
    await render(<HomeScreen />);
    await fireEvent.press(screen.getByRole('button', { name: 'Hide balance' }));
    expect(screen.queryByText('Rp 48.250.000')).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Show balance' }));
    expect(screen.getByText('Rp 48.250.000')).toBeTruthy();
  });
});

describe('Add Transaction', () => {
  it('is opened by the + on Home, which lists the cycle by day', async () => {
    mockMe = { name: 'alice', household_owner_name: 'alice' };
    api.listTransactionsBetween.mockResolvedValue([
      { id: 't1', name: 'Lunch', type: 'expense', amount: 25000, date: '2026-01-15', category_id: 'c1', category_name: 'Meals', category_icon: '🍜', group_id: 'g1', group_name: 'Food', group_icon: '🍽️', group_color: '#FFFFFF', account_name: 'Bank', other_account_name: null, exclude_from_pnl: false },
    ]);
    await render(<HomeScreen />);
    await fireEvent.press(await screen.findByText('Food'));
    expect(screen.getByText('Lunch')).toBeTruthy();
    expect(screen.getAllByText('-Rp 25.000').length).toBeGreaterThan(0);
    await fireEvent.press(screen.getByRole('button', { name: 'Open Lunch' }));
    expect(mockPush).toHaveBeenCalledWith('/transaction-detail?id=t1');
    await fireEvent.press(screen.getByRole('button', { name: 'Add Transaction' }));
    expect(mockPush).toHaveBeenCalledWith('/transaction-new');
  });

  it('shows what is due, one card a kind, and pays from it', async () => {
    mockMe = { name: 'alice', household_owner_name: 'alice' };
    api.getSetting.mockResolvedValue({ cycle_start_day: 1, timezone: 'Asia/Jakarta' });
    api.listRecurring.mockResolvedValue([{ id: 'r1', name: 'Internet', kind: 'expense', amount: 300000, category_icon: '📶', color: '#FFFFFF', due_date: '2000-01-01', paid: false, state: 'active' }]);
    await render(<HomeScreen />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Recurrings, 1' }));
    expect(screen.queryByRole('button', { name: 'CC Bills, 0' })).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Pay Internet' }));
    expect(mockPush).toHaveBeenCalledWith('/manage/pay?kind=recurring&id=r1');
  });
  it('asks for what is missing before saving, with no category on a transfer', async () => {
    api.listAccounts.mockResolvedValue([account('bank_account', 100)]);
    api.listCategories.mockResolvedValue([]);
    api.getSetting.mockResolvedValue({ timezone: 'Asia/Jakarta' });
    await render(<NewTransactionScreen />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Add' }));
    expect(screen.getByText('Enter the amount')).toBeTruthy();
    expect(screen.getByText('Enter a name')).toBeTruthy();
    expect(screen.getByText('Choose a category')).toBeTruthy();
    expect(api.createTransaction).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByText('Transfer'));
    expect(screen.queryByText('Choose a category')).toBeNull();
    expect(screen.getByText('To Account')).toBeTruthy();
    expect(screen.queryByText('Hide from calculations')).toBeNull();
  });

  it('adds an expense with its category, account and receipt id', async () => {
    api.listAccounts.mockResolvedValue([{ id: 'a1', name: 'Cash', type: 'bank_account', balance: 100, icon: 'cash', is_active: true }]);
    api.listCategories.mockResolvedValue([{ id: 'g1', name: 'Daily', icon: '🍜', color: '#888888', type: 'expense', categories: [{ id: 'c1', name: 'Lunch', icon: '🍜' }] }]);
    api.getSetting.mockResolvedValue({ timezone: 'Asia/Jakarta' });
    api.createTransaction.mockReset().mockResolvedValue(undefined);
    await render(<NewTransactionScreen />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Amount (Rp)' }));
    for (const key of ['5', '000', 'Done']) await fireEvent.press(screen.getByRole('button', { name: key }));
    await fireEvent.changeText(screen.getByLabelText('Name'), 'Noodles');
    await fireEvent.press(screen.getByRole('button', { name: 'Category' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Daily' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Lunch' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Account' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Cash' }));
    await fireEvent.changeText(screen.getByLabelText('Receipt ID'), 'r-7');
    await fireEvent.press(screen.getByRole('button', { name: 'Add' }));
    await waitFor(() => expect(api.createTransaction).toHaveBeenCalledWith(expect.objectContaining({ type: 'expense', amount: 5000, name: 'Noodles', category_id: 'c1', account_id: 'a1', receipt_id: 'r-7' })));
  });
});

describe('Home month slider', () => {
  beforeEach(() => api.listAccounts.mockResolvedValue(homeAccounts));
  const selectedMonth = () =>
    screen.getAllByRole('button', { name: /^Month / }).findIndex((b) => b.props.accessibilityState.selected);

  it('starts on the current month, steps with the arrows, jumps by tapping a month, and stops at the ends', async () => {
    mockMe = { name: 'alice', household_owner_name: 'alice' };
    api.listBalanceChanges.mockResolvedValue(homeChanges());
    await render(<HomeScreen />);
    expect(await screen.findByText('▲ +Rp 3.120.000')).toBeTruthy();
    expect(screen.getAllByRole('button', { name: /^Month / })).toHaveLength(5);
    expect(selectedMonth()).toBe(4);
    expect(screen.getByText('Rp 48.250.000')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Next month' }).props.accessibilityState.disabled).toBe(true);

    await fireEvent.press(screen.getByRole('button', { name: 'Previous month' }));
    expect(selectedMonth()).toBe(3);
    expect(screen.getByText('Rp 45.130.000')).toBeTruthy();
    expect(screen.getByText('▲ +Rp 2.720.000')).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: 'Next month' }));
    expect(screen.getByText('Rp 48.250.000')).toBeTruthy();

    // The content below follows the picked cycle.
    await fireEvent.press(screen.getByRole('button', { name: 'Previous month' }));
    const day = expect.any(String);
    await waitFor(() => expect(api.listBudgets).toHaveBeenLastCalledWith(day));
    await waitFor(() => expect(api.listRecurring).toHaveBeenLastCalledWith(day));
    expect(api.listTransactionsBetween).toHaveBeenLastCalledWith(day, day);
    expect(await screen.findByText('No budgets that month')).toBeTruthy();

    // The chart moves along, as far as a year back.
    for (let i = 0; i < 12; i++) await fireEvent.press(screen.getByRole('button', { name: 'Previous month' }));
    expect(selectedMonth()).toBe(0);
    expect(screen.getByRole('button', { name: 'Previous month' }).props.accessibilityState.disabled).toBe(true);
  });
});

describe('Shared cycle', () => {
  it('keeps the cycle picked on one page when another one opens', async () => {
    api.listAccounts.mockResolvedValue(homeAccounts);
    api.listBalanceChanges.mockResolvedValue(homeChanges());
    mockMe = { name: 'alice', household_owner_name: 'alice' };
    const first = await render(<HomeScreen />);
    expect(await screen.findByText('▲ +Rp 3.120.000')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Previous month' }));
    await first.unmount();

    await render(<HomeScreen />);
    expect(await screen.findByText('▲ +Rp 2.720.000')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Next month' }).props.accessibilityState.disabled).toBe(false);
  });
});

describe('Budget transactions', () => {
  it('lists only what the cycle counted on the budget', async () => {
    mockParams = { id: 'b1' };
    api.listBudgets.mockResolvedValue([
      { id: 'b1', category_id: null, group_id: 'g1', period_type: 'monthly_cycle', start_date: '2026-01-01', end_date: null, amount: 100, paid_offset: 0, state: 'active', target_name: 'Food', target_icon: '🍜', color: '#888888', cycle_amount: 100, adjusted: false, spent: 10, remaining: 90 },
    ]);
    api.budgetHistory.mockResolvedValue([{ cycle_month: '2026-11-01', start: '2026-11-01', end: '2026-11-30', current: true, amount: 100, adjusted: false, spent: 10 }]);
    const row = (id: string, extra: object) => ({ id, date: '2026-11-02', name: id, amount: 10, type: 'expense', group_id: 'g1', category_id: 'c1', category_name: 'Lunch', account_name: 'Cash', exclude_from_pnl: false, ...extra });
    api.listTransactionsBetween.mockResolvedValue([row('Counted', {}), row('Hidden', { exclude_from_pnl: true }), row('Elsewhere', { group_id: 'g2' }), row('Refund', { type: 'income' })]);
    await render(<BudgetTransactionsScreen />);
    // A group budget shows its categories first.
    const category = await screen.findByRole('button', { name: 'Lunch, category' });
    expect(screen.queryByText('Counted')).toBeNull();
    await fireEvent.press(category);
    expect(await screen.findByText('Counted')).toBeTruthy();
    for (const name of ['Hidden', 'Elsewhere', 'Refund']) expect(screen.queryByText(name)).toBeNull();
    expect(api.listTransactionsBetween).toHaveBeenCalledWith('2026-11-01', '2026-11-30');
    await fireEvent.press(screen.getByRole('button', { name: 'Open Counted' }));
    expect(mockPush).toHaveBeenCalledWith('/transaction-detail?id=Counted');
  });

  it('lists a category budget at once, and looks back at a past cycle without a warning', async () => {
    mockParams = { id: 'b2', date: '2026-10-05' };
    api.listBudgets.mockResolvedValue([
      { id: 'b2', category_id: 'c1', group_id: null, period_type: 'monthly_cycle', start_date: '2026-01-01', end_date: null, amount: 100, paid_offset: 0, state: 'active', target_name: 'Lunch', target_icon: '🍜', color: '#888888', cycle_amount: 100, adjusted: false, spent: 90, remaining: 10 },
    ]);
    api.budgetHistory.mockResolvedValue([{ cycle_month: '2026-10-01', start: '2026-10-01', end: '2026-10-31', current: false, amount: 100, adjusted: false, spent: 90 }]);
    api.listTransactionsBetween.mockResolvedValue([{ id: 't1', date: '2026-10-02', name: 'Noodles', amount: 90, type: 'expense', group_id: 'g1', category_id: 'c1', category_name: 'Lunch', account_name: 'Cash', exclude_from_pnl: false }]);
    await render(<BudgetTransactionsScreen />);
    expect(await screen.findByRole('button', { name: 'Open Noodles' })).toBeTruthy();
    expect(screen.getByText('left unspent')).toBeTruthy();
    expect(screen.queryByText('Near limit')).toBeNull();
  });
});

describe('Transaction page', () => {
  const lunch = {
    id: 't1', type: 'expense', date: '2026-11-02', name: 'Lunch', description: 'With Bob', amount: 100, category_id: 'c1', category_name: 'Food', group_name: 'Daily', account_id: 'a1',
    account_name: 'Cash', installment_term: 0, flagged: false, exclude_from_pnl: false, created_via_solms: true, receipt_id: 'r-123', vendor_name: 'Corner Shop', created_by: 'u1',
  };
  beforeEach(() => {
    mockParams = { id: 't1' };
    api.listMembers.mockResolvedValue([{ user_id: 'u1', name: 'alice' }]);
    api.listAccounts.mockResolvedValue([]);
    api.listCategories.mockResolvedValue([]);
    api.getTransaction.mockResolvedValue(lunch);
    api.updateTransaction.mockReset().mockResolvedValue(undefined);
    mockBack.mockClear();
  });

  it('reads like a record, and opens its receipt', async () => {
    await render(<TransactionScreen />);
    expect(await screen.findByDisplayValue('Lunch')).toBeTruthy();
    for (const text of ['Expense', 'Food', 'Daily', 'Cash', 'Alice', 'Created via Solms']) expect(screen.getByText(text)).toBeTruthy();
    expect(screen.getByDisplayValue('Corner Shop')).toBeTruthy();
    expect(screen.getByText('-Rp 100')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Save changes' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Undo all' })).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Open receipt' }));
    expect(mockPush).toHaveBeenCalledWith('/manage/receipt-transactions?id=r-123');
  });

  it('saves only what changed, once Save is pressed', async () => {
    await render(<TransactionScreen />);
    await fireEvent.changeText(await screen.findByLabelText('Name'), 'Dinner');
    await fireEvent.changeText(screen.getByLabelText('Receipt ID'), 'r-456');
    await fireEvent.press(screen.getByRole('switch', { name: 'Flagged' }));
    expect(screen.getAllByTestId('changed')).toHaveLength(3);
    expect(screen.queryByRole('button', { name: 'Open receipt' })).toBeNull();
    expect(api.updateTransaction).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByRole('button', { name: 'Save changes' }));
    await waitFor(() => expect(api.updateTransaction).toHaveBeenCalledWith('t1', { name: 'Dinner', receipt_id: 'r-456', flagged: true }));
    await waitFor(() => expect(mockBack).toHaveBeenCalled());
  });

  it('undoes all, and asks before leaving with changes', async () => {
    await render(<TransactionScreen />);
    await fireEvent.changeText(await screen.findByLabelText('Name'), 'Dinner');
    await fireEvent.press(screen.getByRole('button', { name: 'Undo all' }));
    expect(screen.getByDisplayValue('Lunch')).toBeTruthy();
    await fireEvent.changeText(screen.getByLabelText('Name'), 'Dinner');
    await fireEvent.press(screen.getByRole('button', { name: 'Back' }));
    expect(screen.getByText('Discard changes?')).toBeTruthy();
    expect(mockBack).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByRole('button', { name: 'Discard' }));
    expect(mockBack).toHaveBeenCalled();
    expect(api.updateTransaction).not.toHaveBeenCalled();
  });

  it('asks again before deleting', async () => {
    api.deleteTransaction.mockResolvedValue(undefined);
    await render(<TransactionScreen />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Delete Transaction' }));
    expect(api.deleteTransaction).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByRole('button', { name: 'Delete' }));
    await waitFor(() => expect(api.deleteTransaction).toHaveBeenCalledWith('t1'));
    await waitFor(() => expect(mockBack).toHaveBeenCalled());
  });
});

describe('Config', () => {
  it('shows name and username only, and logs out', async () => {
    mockMe = { name: 'anne-marie de vries', username: 'anne.marie', email: 'anne@example.com', household_owner_name: 'alice smith' };
    await render(<ConfigScreen />);
    expect(screen.getByText('Anne-Marie De Vries')).toBeTruthy();
    expect(screen.getByText('@anne.marie')).toBeTruthy();
    expect(screen.queryByText('anne@example.com')).toBeNull();
    expect(screen.getByText("Alice Smith's household")).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Log out' }));
    expect(screen.getByText('Log out?')).toBeTruthy();
    expect(mockSignOut).not.toHaveBeenCalled();
    await fireEvent.press(screen.getAllByRole('button', { name: 'Log out' }).at(-1)!);
    expect(mockSignOut).toHaveBeenCalled();
  });
});

describe('LoginScreen', () => {
  it('logs in with the cleaned identifier, then reloads the user', async () => {
    api.login.mockResolvedValue({});
    await render(<LoginScreen />);
    await fireEvent.changeText(screen.getByLabelText('Email or username'), '  Alice@Example.com ');
    await fireEvent.changeText(screen.getByLabelText('Password'), 'correct horse');
    await fireEvent.press(screen.getByRole('button', { name: 'Log in' }));
    await waitFor(() => expect(mockReload).toHaveBeenCalled());
    expect(api.login).toHaveBeenCalledWith('alice@example.com', 'correct horse');
  });

  it('shows the worker message for wrong credentials', async () => {
    api.login.mockRejectedValue(new ApiError(401, 'invalid_credentials', 'Wrong email, username or password'));
    await render(<LoginScreen />);
    await fireEvent.changeText(screen.getByLabelText('Email or username'), 'alice');
    await fireEvent.changeText(screen.getByLabelText('Password'), 'nope nope');
    await fireEvent.press(screen.getByRole('button', { name: 'Log in' }));
    expect(await screen.findByText('Wrong email, username or password')).toBeTruthy();
    expect(mockReload).not.toHaveBeenCalled();
  });

  it('offers to resend the link when the email is not verified', async () => {
    api.login.mockRejectedValue(new ApiError(403, 'email_not_verified', 'Please verify your email first'));
    api.resendVerification.mockResolvedValue({});
    await render(<LoginScreen />);
    await fireEvent.changeText(screen.getByLabelText('Email or username'), 'alice');
    await fireEvent.changeText(screen.getByLabelText('Password'), 'correct horse');
    await fireEvent.press(screen.getByRole('button', { name: 'Log in' }));
    await fireEvent.press(await screen.findByRole('button', { name: 'Send the link again' }));
    await waitFor(() => expect(api.resendVerification).toHaveBeenCalledWith('alice'));
    expect(await screen.findByRole('button', { name: /Send the link again in \d+s/ })).toBeTruthy();
  });

  it('offers sign up again when the sign-up was abandoned', async () => {
    api.login.mockRejectedValue(new ApiError(403, 'signup_abandoned', 'This sign-up was abandoned, please sign up again'));
    await render(<LoginScreen />);
    await fireEvent.changeText(screen.getByLabelText('Email or username'), 'alice');
    await fireEvent.changeText(screen.getByLabelText('Password'), 'correct horse');
    await fireEvent.press(screen.getByRole('button', { name: 'Log in' }));
    expect(await screen.findByText('Sign up again')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Send the link again' })).toBeNull();
  });

  it('hides the Google button when no client ID is configured', async () => {
    await render(<LoginScreen />);
    expect(screen.queryByRole('button', { name: 'Continue with Google' })).toBeNull();
  });
});

describe('SignupScreen', () => {
  it('keeps only lowercase a-z, 0-9, . and _ in the username, and letters in the name', async () => {
    await render(<SignupScreen />);
    await fireEvent.changeText(screen.getByLabelText('Username'), 'Al ice-S!.x');
    await fireEvent.changeText(screen.getByLabelText('Name'), 'Anne2 Marie');
    expect(screen.getByLabelText('Username').props.value).toBe('alices.x');
    expect(screen.getByLabelText('Name').props.value).toBe('Anne Marie');
  });

  it('shows the strength meter and blocks a weak or mismatched password', async () => {
    await render(<SignupScreen />);
    await fireEvent.changeText(screen.getByLabelText('Email'), 'alice@example.com');
    await fireEvent.changeText(screen.getByLabelText('Username'), 'alice');
    await fireEvent.changeText(screen.getByLabelText('Name'), 'Alice');
    await fireEvent.changeText(screen.getByLabelText('Password'), 'abc');
    expect(screen.getByLabelText('Password strength: Weak')).toBeTruthy();
    await fireEvent.changeText(screen.getByLabelText('Password'), 'Sturdy-Pass-123');
    expect(screen.getByLabelText('Password strength: Strong')).toBeTruthy();
    await fireEvent.changeText(screen.getByLabelText('Repeat password'), 'Sturdy-Pass-124');
    await fireEvent.press(screen.getByRole('button', { name: 'Create account' }));
    expect(await screen.findByText('Passwords do not match')).toBeTruthy();
    expect(api.signUp).not.toHaveBeenCalled();
  });
});

describe('Household menu', () => {
  it('lists the household choices and opens the one pressed', async () => {
    await render(<ConfigScreen />);
    for (const name of ['Recurring', 'Loan', 'Lend & Borrow', 'Credit Card Bills', 'Budget', 'Category', 'Household Member']) {
      expect(screen.getByRole('button', { name })).toBeTruthy();
    }
    await fireEvent.press(screen.getByRole('button', { name: 'Loan' }));
    expect(mockPush).toHaveBeenCalledWith('/manage/loans');
    await fireEvent.press(screen.getByRole('button', { name: 'Lend & Borrow' }));
    expect(mockPush).toHaveBeenCalledWith('/manage/lend-borrow');
  });
});

describe('Edit profile and household settings', () => {
  it('opens both from the Config tab', async () => {
    await render(<ConfigScreen />);
    await fireEvent.press(screen.getByRole('button', { name: 'My Profile' }));
    expect(mockPush).toHaveBeenCalledWith('/manage/profile');
    await fireEvent.press(screen.getByRole('button', { name: 'Household Settings' }));
    expect(mockPush).toHaveBeenCalledWith('/manage/settings');
  });

  it('saves the cleaned name and username, reads me again and goes back', async () => {
    mockMe = { name: 'alice', username: 'alice', email: 'alice@example.com', date_of_birth_declined: false };
    api.updateProfile.mockResolvedValue({});
    await render(<ProfileScreen />);
    await fireEvent.changeText(screen.getByLabelText('Name'), 'Bob  Smith');
    await fireEvent.press(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(mockBack).toHaveBeenCalled());
    expect(api.updateProfile).toHaveBeenCalledWith({ name: 'bob smith', username: 'alice', date_of_birth_declined: false, date_of_birth: '' });
    expect(mockReload).toHaveBeenCalled();
  });

  it('picks a birth date from a calendar that starts 18 years back, and can decline it', async () => {
    mockMe = { name: 'alice', username: 'alice', email: 'alice@example.com', gender: null, date_of_birth: null, date_of_birth_declined: false };
    api.updateProfile.mockResolvedValue({});
    await render(<ProfileScreen />);
    await fireEvent.press(screen.getByRole('tab', { name: 'Female' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Date of Birth' }));
    const year = new Date().getFullYear() - 18;
    expect(screen.getByRole('button', { name: `Year: ${year}` })).toBeTruthy();
    await fireEvent.press(screen.getAllByRole('button', { name: new RegExp(`^1 \\w+ ${year}$`) })[0]!);
    expect(screen.getByText(new RegExp(`^1 \\w+ ${year}$`))).toBeTruthy();
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Rather not say my date of birth' }));
    expect(screen.queryByText(new RegExp(`^1 \\w+ ${year}$`))).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(mockBack).toHaveBeenCalled());
    expect(api.updateProfile).toHaveBeenCalledWith({ name: 'alice', username: 'alice', gender: 'female', date_of_birth_declined: true });
  });

  it('opens the calendar on the saved date', async () => {
    mockMe = { name: 'alice', username: 'alice', email: 'alice@example.com', gender: null, date_of_birth: '1990-02-28', date_of_birth_declined: false };
    await render(<ProfileScreen />);
    await fireEvent.press(screen.getByRole('button', { name: 'Date of Birth' }));
    expect(screen.getByRole('button', { name: 'Month: February' })).toBeTruthy();
    expect(screen.getByRole('button', { name: '28 February 1990' }).props.accessibilityState.selected).toBe(true);
  });

  it('picks the time zone from a list shown as GMT offsets', async () => {
    mockMe = { is_owner: false };
    api.getSetting.mockResolvedValue({ cycle_start_day: 1, savings_target_amount: 0, savings_target_metrics: 'net_balance', timezone: 'Asia/Jakarta' });
    api.updateSetting.mockResolvedValue({});
    await render(<SettingsScreen />);
    expect(await screen.findByText('GMT+7 · Jakarta (WIB)')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Time zone' }));
    await fireEvent.press(screen.getByRole('button', { name: 'GMT+9 · Tokyo' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(mockBack).toHaveBeenCalled());
    expect(api.updateSetting).toHaveBeenCalledWith(expect.objectContaining({ timezone: 'Asia/Tokyo' }));
  });

  it('lets the owner name the household', async () => {
    mockMe = { is_owner: true, household_name: null, household_owner_name: 'alice' };
    api.getSetting.mockResolvedValue({ cycle_start_day: 1, savings_target_amount: 0, savings_target_metrics: 'net_balance', timezone: 'Asia/Jakarta' });
    api.updateSetting.mockResolvedValue({});
    api.updateHousehold.mockResolvedValue({});
    await render(<SettingsScreen />);
    await fireEvent.changeText(await screen.findByLabelText('Household name'), 'The Latte House');
    await fireEvent.press(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(mockBack).toHaveBeenCalled());
    expect(api.updateHousehold).toHaveBeenCalledWith('The Latte House');
  });

  it('heads the household menu on Config with the name', async () => {
    mockMe = { household_name: 'The Latte House', household_owner_name: 'alice' };
    await render(<ConfigScreen />);
    expect(screen.getByText('The Latte House')).toBeTruthy();
  });

  it('shows the saved settings and saves the changes', async () => {
    api.getSetting.mockResolvedValue({ cycle_start_day: 1, savings_target_amount: 0, savings_target_metrics: 'net_balance', timezone: 'Asia/Jakarta' });
    api.updateSetting.mockResolvedValue({});
    await render(<SettingsScreen />);
    await screen.findByLabelText('Cycle start day');
    await typeMoney('Cycle start day', '40');
    await fireEvent.press(screen.getByRole('button', { name: 'Save' }));
    expect(screen.getByText('Cycle start day must be 1 to 31')).toBeTruthy();
    await typeMoney('Cycle start day', '25');
    await fireEvent.press(screen.getByRole('tab', { name: 'Net Worth' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(mockBack).toHaveBeenCalled());
    expect(api.updateSetting).toHaveBeenCalledWith({ cycle_start_day: 25, savings_target_amount: 0, savings_target_metrics: 'net_worth', timezone: 'Asia/Jakarta' });
  });
});

describe('Password and account', () => {
  it('Config opens Change Password and Delete account', async () => {
    await render(<ConfigScreen />);
    await fireEvent.press(screen.getByRole('button', { name: 'Change Password' }));
    expect(mockPush).toHaveBeenCalledWith('/manage/password');
    await fireEvent.press(screen.getByRole('link', { name: 'Delete account' }));
    expect(mockPush).toHaveBeenCalledWith('/manage/delete-account');
  });

  it('changes the password', async () => {
    mockMe = { username: 'alice', has_password: true };
    api.changePassword.mockResolvedValue({});
    await render(<PasswordScreen />);
    await fireEvent.changeText(screen.getByLabelText('Current password'), 'Sturdy-Pass-123');
    await fireEvent.changeText(screen.getByLabelText('New password'), 'Another-Pass-456');
    await fireEvent.changeText(screen.getByLabelText('Repeat password'), 'Another-Pass-456');
    await fireEvent.press(screen.getByRole('button', { name: 'Change Password' }));
    expect(await screen.findByText('Password changed. Your other devices are logged out.')).toBeTruthy();
  });

  it('asks for the password before deleting, then logs out', async () => {
    mockMe = { has_password: true };
    api.deactivateAccount.mockResolvedValue({});
    await render(<DeleteAccountScreen />);
    expect(screen.getByRole('button', { name: 'Delete my account' })).toBeDisabled();
    await fireEvent.changeText(screen.getByLabelText('Current password'), 'Sturdy-Pass-123');
    await fireEvent.press(screen.getByRole('button', { name: 'Delete my account' }));
    expect(api.deactivateAccount).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByRole('button', { name: 'Delete account' }));
    await waitFor(() => expect(mockSignOut).toHaveBeenCalled());
  });
});

describe('Solms chat', () => {
  beforeEach(() => api.solmsHistory.mockResolvedValue({ messages: [], more: false }));

  it('sends a chosen photo without any words', async () => {
    mockPhoto = 'file:///receipt.jpg';
    api.uploadSolmsPhoto.mockResolvedValue('img-1');
    api.askSolms.mockResolvedValue({ reply: 'I read it.' });
    await render(<SolmsChatScreen />);
    await fireEvent.press(screen.getByRole('button', { name: 'Attach photo' }));
    await fireEvent.press(await screen.findByRole('button', { name: 'Send' }));
    expect(await screen.findByText('I read it.')).toBeTruthy();
    expect(api.uploadSolmsPhoto).toHaveBeenCalledWith('file:///receipt.jpg');
    expect(api.askSolms).toHaveBeenCalledWith('', 'img-1');
    expect(screen.getByLabelText('Photo you sent')).toBeTruthy();
  });

  it('shows a photo from the past chat again, with its words', async () => {
    api.solmsHistory.mockResolvedValue({ messages: [{ id: 5, from: 'me', text: '[photo] lunch', image_id: 'img-9' }], more: false });
    api.solmsPhoto.mockResolvedValue('data:image/jpeg;base64,AAAA');
    await render(<SolmsChatScreen />);
    expect(await screen.findByLabelText('Photo you sent')).toBeTruthy();
    expect(screen.getByText('lunch')).toBeTruthy();
    expect(api.solmsPhoto).toHaveBeenCalledWith('img-9');
  });

  it('shows the past chat and loads older messages at the top', async () => {
    api.solmsHistory.mockResolvedValueOnce({ messages: [{ id: 21, from: 'me', text: 'newer one' }], more: true });
    api.solmsHistory.mockResolvedValueOnce({ messages: [{ id: 2, from: 'solms', text: 'older one' }], more: false });
    await render(<SolmsChatScreen />);
    expect(await screen.findByText('newer one')).toBeTruthy();
    expect(screen.queryByText(/aku King Sol/)).toBeNull();
    await fireEvent.scroll(screen.getByTestId('thread'), { nativeEvent: { contentOffset: { y: 0 } } });
    expect(await screen.findByText('older one')).toBeTruthy();
    expect(api.solmsHistory).toHaveBeenLastCalledWith(21);
  });

  it('sends a message, shows the reply and goes Back', async () => {
    api.askSolms.mockResolvedValue({ reply: 'Good to see you.' });
    await render(<SolmsChatScreen />);
    await fireEvent.changeText(screen.getByLabelText('Message'), 'Hello there');
    await fireEvent.press(screen.getByRole('button', { name: 'Send' }));
    expect(screen.getByText('Hello there')).toBeTruthy();
    expect(await screen.findByText('Good to see you.')).toBeTruthy();
    expect(api.askSolms).toHaveBeenCalledWith('Hello there');
    await fireEvent.press(screen.getByRole('button', { name: 'Back' }));
    expect(mockBack).toHaveBeenCalled();
  });
});

describe('Solms proposals', () => {
  const card = (id: string) => ({ id, status: 'pending', type: 'expense', title: 'Latte', date: '2027-01-15', amount: 25000, account: 'Bank', category: 'Coffee' });
  const say = async (text: string) => {
    await fireEvent.changeText(screen.getByLabelText('Message'), text);
    await fireEvent.press(screen.getByRole('button', { name: 'Send' }));
  };

  it('saves only by Confirm', async () => {
    api.solmsHistory.mockResolvedValue({ messages: [], more: false });
    api.askSolms.mockResolvedValue({ reply: 'Check it', proposals: [card('p1')] });
    api.confirmProposal.mockResolvedValue({ reply: 'Saved, enjoy your latte' });
    await render(<SolmsChatScreen />);
    await say('latte 25k');
    await fireEvent.press(await screen.findByRole('button', { name: 'Confirm' }));
    expect(api.confirmProposal).toHaveBeenCalledWith('p1', undefined);
    expect(await screen.findByText('CONFIRMED')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Confirm' })).toBeNull();
    expect(await screen.findByText('Saved, enjoy your latte')).toBeTruthy();
  });

  it('keeps a card through a question, and stamps it revised or cancelled when Solms says so', async () => {
    api.solmsHistory.mockResolvedValue({ messages: [], more: false });
    api.askSolms.mockResolvedValueOnce({ reply: 'Check it', proposals: [card('p1')] });
    api.askSolms.mockResolvedValueOnce({ reply: 'From your bank.' });
    api.askSolms.mockResolvedValueOnce({ reply: 'Changed', closed: 'revised', proposals: [card('p2')] });
    api.askSolms.mockResolvedValueOnce({ reply: 'Fine', closed: 'cancelled' });
    await render(<SolmsChatScreen />);
    await say('latte 25k');
    await screen.findByText('Check it');
    await say('which account?');
    await screen.findByText('From your bank.');
    expect(screen.getByRole('button', { name: 'Confirm' })).toBeTruthy();
    await say('make it 30k');
    expect(await screen.findByText('REVISED')).toBeTruthy();
    await say('actually do not record this one');
    expect(await screen.findByText('CANCELLED')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Confirm' })).toBeNull();
  });

  it('takes a bare yes or no to the waiting card without asking Solms', async () => {
    api.solmsHistory.mockResolvedValue({ messages: [], more: false });
    api.askSolms.mockResolvedValue({ reply: 'Check it', proposals: [card('p1')] });
    api.confirmProposal.mockResolvedValue({ reply: 'Done' });
    await render(<SolmsChatScreen />);
    await say('latte 25k');
    await screen.findByText('Check it');
    await say('Yes');
    expect(await screen.findByText('CONFIRMED')).toBeTruthy();
    expect(api.confirmProposal).toHaveBeenCalledWith('p1', 'Yes');
    expect(api.askSolms).toHaveBeenCalledTimes(1);
    api.askSolms.mockResolvedValue({ reply: 'Check again', proposals: [card('p2')] });
    api.cancelProposal.mockResolvedValue({ reply: 'Nothing saved.' });
    await say('another latte');
    await screen.findByText('Check again');
    await say('never mind');
    expect(await screen.findByText('CANCELLED')).toBeTruthy();
    expect(api.cancelProposal).toHaveBeenCalledWith('p2', 'never mind');
    expect(api.askSolms).toHaveBeenCalledTimes(2);
  });

  it('shows what the accounts hold, warns near a limit, and turns a transfer around', async () => {
    api.listAccounts.mockResolvedValue([
      { id: 'b', name: 'Bank', type: 'bank_account', balance: 400000, is_active: true, icon: 'bank' },
      { id: 'v', name: 'Visa', type: 'credit_card', balance: -900000, credit_limit: 1000000, is_active: true, icon: 'card' },
    ]);
    api.solmsHistory.mockResolvedValue({ messages: [], more: false });
    const move = { ...card('p1'), kind: 'transfer', type: 'transfer', account: 'Bank', to_account: 'Visa' };
    api.askSolms.mockResolvedValue({ reply: 'Check it', proposals: [move, { ...card('p2'), kind: 'transaction', account: 'Visa', amount: 200000 }] });
    api.swapProposal.mockResolvedValue({ ...move, account: 'Visa', to_account: 'Bank' });
    await render(<SolmsChatScreen />);
    await say('move it');
    expect(await screen.findByText('This goes over the limit by Rp 100.000')).toBeTruthy();
    expect(screen.getByText('Rp 400.000')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Swap accounts' }));
    expect(api.swapProposal).toHaveBeenCalledWith('p1');
  });
});

describe('Solms reply', () => {
  it('shows why when there is no reply', async () => {
    api.askSolms.mockRejectedValue(new ApiError(502, 'solms_unavailable', 'Solms could not answer, please try again'));
    await render(<SolmsChatScreen />);
    await fireEvent.changeText(screen.getByLabelText('Message'), 'Hello');
    await fireEvent.press(screen.getByRole('button', { name: 'Send' }));
    expect(await screen.findByText('Solms could not answer, please try again')).toBeTruthy();
  });
});

describe('Solms moods', () => {
  it('speaks from his box, and the line joins the chat once answered', async () => {
    api.askSolms.mockResolvedValueOnce({ reply: 'Noted it.', mood: 'happy' }).mockResolvedValueOnce({ reply: 'Again.' });
    await render(<SolmsChatScreen />);
    expect(await screen.findByText(/aku King Sol/)).toBeTruthy();
    await fireEvent.changeText(screen.getByLabelText('Message'), 'Hello');
    await fireEvent.press(screen.getByRole('button', { name: 'Send' }));
    expect(await screen.findByText('Noted it.')).toBeTruthy();
    expect(screen.queryByText(/aku King Sol/)).toBeNull();
    expect(screen.queryByText('King Sol', { exact: true, includeHiddenElements: true })).toBeTruthy();
    await fireEvent.changeText(screen.getByLabelText('Message'), 'More');
    await fireEvent.press(screen.getByRole('button', { name: 'Send' }));
    // The earlier line is a bubble now, under his name.
    expect(await screen.findByText('Again.')).toBeTruthy();
    expect(screen.getByText('Noted it.')).toBeTruthy();
    expect(screen.getAllByText('King Sol')).toHaveLength(2);
  });
});

describe('Solms greeting', () => {
  it('opens with a fresh hello', async () => {
    api.solmsHistory.mockResolvedValue({ messages: [], more: false });
    api.greetSolms.mockResolvedValue({ reply: 'Hey, what did we buy?' });
    await render(<SolmsChatScreen />);
    expect(await screen.findByText('Hey, what did we buy?')).toBeTruthy();
    expect(screen.queryByText(/aku King Sol/)).toBeNull();
  });
});

describe('Solms speaking', () => {
  beforeEach(() => api.solmsHistory.mockResolvedValue({ messages: [], more: false }));
  afterEach(() => (mockNight = false));

  it('shows a figure between ** in bold, without the marks', async () => {
    api.solmsHistory.mockResolvedValue({ messages: [{ id: 3, from: 'solms', text: 'Sisa **Rp 75.000** saja' }], more: false });
    await render(<SolmsChatScreen />);
    const figure = await screen.findByText('Rp 75.000');
    expect(figure).toHaveStyle({ fontFamily: 'PlusJakartaSans_700Bold' });
    expect(screen.queryByText(/\*\*/)).toBeNull();
  });

  it('sleeps when opened at night, and works as usual once a message wakes him', async () => {
    mockNight = true;
    api.askSolms.mockResolvedValue({ reply: 'Siap, kucatat.' });
    await render(<SolmsChatScreen />);
    expect(screen.getByText('Zzzz... zz...')).toBeTruthy();
    expect(screen.queryByText(/aku King Sol/)).toBeNull();
    await fireEvent.changeText(screen.getByLabelText('Message'), 'Halo');
    expect(screen.getByText('Zzzz... zz...')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Send' }));
    expect(await screen.findByText('Siap, kucatat.')).toBeTruthy();
    expect(screen.queryByText('Zzzz... zz...')).toBeNull();
  });

  it('dozes off after 15 to 20 seconds left alone, counted from the last letter typed', async () => {
    jest.useFakeTimers();
    const { result } = await renderHook(() => useKingSol());
    const pass = (ms: number) => act(async () => void jest.advanceTimersByTime(ms));
    await act(async () => result.current.watch('H'));
    await act(async () => result.current.speak('Halo', 'greeting'));
    await pass(7000);
    expect(result.current.mood).toBe('idle');
    await pass(10_000);
    await act(async () => result.current.watch('Ha'));
    await pass(14_000);
    expect(result.current.mood).toBe('idle');
    await pass(7000);
    expect(result.current.mood).toBe('sleepy');
    jest.useRealTimers();
  });

  it('taps while thinking: silent first beat, two beats, then every second one, and cut off by the reply', async () => {
    jest.useFakeTimers();
    const taps = jest.spyOn(sound, 'playThinking').mockImplementation(() => {});
    const stop = jest.spyOn(sound, 'stopThinking').mockImplementation(() => {});
    const sol = { mood: 'ponder', talk: { id: 0, seconds: 0 }, look: null, thinking: true } as unknown as KingSolState;
    const view = await render(<Dialogue sol={sol} />);
    const pass = (ms: number) => act(async () => void jest.advanceTimersByTime(ms));
    await pass(899);
    expect(taps).not.toHaveBeenCalled();
    await pass(901);
    expect(taps).toHaveBeenCalledTimes(2);
    await pass(900);
    expect(taps).toHaveBeenCalledTimes(2);
    await pass(900 * 20);
    expect(taps).toHaveBeenCalledTimes(12);
    expect(taps).toHaveBeenLastCalledWith(0.5);
    await view.unmount();
    expect(stop).toHaveBeenCalled();
    await pass(5000);
    expect(taps).toHaveBeenCalledTimes(12);
    taps.mockRestore();
    stop.mockRestore();
    jest.useRealTimers();
  });
});

describe('Accounts', () => {
  const account = (over: Record<string, unknown>) => ({
    id: String(Math.random()), target_saving: null, credit_limit: null, bill_day: null, balance: 0, is_active: true, icon: 'cash', ...over,
  });

  it('shows 20 cards a page and starts a tab at page 1', async () => {
    const many = Array.from({ length: 45 }, (_, i) => account({ name: `Bank ${i + 1}`, type: 'bank_account' }));
    api.listAccounts.mockResolvedValue(many);
    await render(<AccountsScreen />);
    expect(await screen.findByText('Page 1 of 3')).toBeTruthy();
    expect(screen.getByText('Bank 20')).toBeTruthy();
    expect(screen.queryByText('Bank 21')).toBeNull();

    await fireEvent.press(screen.getByRole('button', { name: 'Next page' }));
    expect(screen.getByText('Bank 21')).toBeTruthy();
    expect(screen.queryByText('Bank 20')).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Next page' }));
    expect(screen.getByText('Page 3 of 3')).toBeTruthy();
    expect(screen.getByText('Bank 45')).toBeTruthy();

    await fireEvent.press(screen.getByRole('tab', { name: 'Saving' }));
    expect(screen.queryByText(/^Page /)).toBeNull();
    await fireEvent.press(screen.getByRole('tab', { name: 'Balance' }));
    expect(screen.getByText('Page 1 of 3')).toBeTruthy();
  });

  it('has three tabs and lists the accounts of each type', async () => {
    api.listAccounts.mockResolvedValue([
      account({ name: 'Main Bank', type: 'bank_account', balance: 1_500_000 }),
      account({ name: 'Card A', type: 'credit_card', credit_limit: 5_000_000, bill_day: 0, balance: -1_000_000 }),
      account({ name: 'Card B', type: 'credit_card', credit_limit: 2_000_000, bill_day: 23, balance: 0 }),
      account({ name: 'Rainy Day', type: 'saving_account', target_saving: 10_000_000, balance: 2_500_000 }),
    ]);
    await render(<AccountsScreen />);
    expect(await screen.findByText('Main Bank')).toBeTruthy();
    // On its row and as the total of the tab.
    expect(screen.getAllByText('Rp 1.500.000')).toHaveLength(2);
    expect(screen.getByText('Total balance')).toBeTruthy();
    expect(screen.queryByText('Card A')).toBeNull();

    await fireEvent.press(screen.getByRole('tab', { name: 'Credit Card' }));
    expect(screen.getByText('Card A')).toBeTruthy();
    expect(screen.getByText('Card B')).toBeTruthy();
    expect(screen.getAllByText('Rp 1.000.000')).toHaveLength(2);
    expect(screen.getByText('Rp 6.000.000 left of Rp 7.000.000')).toBeTruthy();
    expect(screen.getByText('Bill day unknown')).toBeTruthy();
    expect(screen.getByText('Bill day 23')).toBeTruthy();
    expect(screen.queryByText('Main Bank')).toBeNull();

    await fireEvent.press(screen.getByRole('tab', { name: 'Saving' }));
    expect(screen.getByText('Rainy Day')).toBeTruthy();
    expect(screen.getByText('Target Rp 10.000.000')).toBeTruthy();
  });

  it('says so when a tab has no accounts, and when loading fails', async () => {
    api.listAccounts.mockResolvedValueOnce([]);
    await render(<AccountsScreen />);
    expect(await screen.findByText('No bank accounts yet')).toBeTruthy();
    await fireEvent.press(screen.getByRole('tab', { name: 'Saving' }));
    expect(screen.getByText('No saving accounts yet')).toBeTruthy();

    api.listAccounts.mockRejectedValueOnce(new Error('offline'));
    await render(<AccountsScreen />);
    expect(await screen.findByText('Could not load your accounts')).toBeTruthy();
  });
});

/** Opens a money field's calculator, presses the keys and closes it. */
async function typeMoney(label: string, keys: string) {
  await fireEvent.press(await screen.findByRole('button', { name: label }));
  for (const key of keys.match(/000|./g)!) {
    const name = { ',': 'Decimal comma', '+': 'Plus', '-': 'Minus', '*': 'Multiply', '/': 'Divide' }[key] ?? key;
    await fireEvent.press(screen.getByRole('button', { name }));
  }
  await fireEvent.press(screen.getByRole('button', { name: 'Done' }));
}

describe('Add Account', () => {
  it('the Accounts screen has a + button (Add Account) that opens the form on the current tab', async () => {
    api.listAccounts.mockResolvedValue([]);
    await render(<AccountsScreen />);
    await fireEvent.press(screen.getByRole('tab', { name: 'Saving' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Add Account' }));
    expect(mockPush).toHaveBeenCalledWith('/account-new?type=saving_account');
  });

  it('adds a bank account with an opening balance and goes back', async () => {
    api.createAccount.mockResolvedValue('id-1');
    await render(<NewAccountScreen />);
    await fireEvent.changeText(screen.getByLabelText('Name'), 'Main Bank');
    await typeMoney('Initial balance', '1500000');
    await fireEvent.press(screen.getByRole('button', { name: 'Add Account' }));
    await waitFor(() => expect(api.createAccount).toHaveBeenCalledWith({ name: 'Main Bank', type: 'bank_account', opening_balance: 1500000 }));
    expect(mockBack).toHaveBeenCalled();
  });

  it('Account Type is three choices side by side, and the back arrow returns', async () => {
    await render(<NewAccountScreen />);
    expect(screen.queryByLabelText('Credit limit')).toBeNull();
    expect(screen.getByRole('tab', { name: 'Balance' })).toBeTruthy();
    expect(screen.getByRole('tab', { name: 'Saving' })).toBeTruthy();
    await fireEvent.press(screen.getByRole('tab', { name: 'Credit Card' }));
    expect(screen.getByLabelText('Credit limit')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Back' }));
    expect(mockBack).toHaveBeenCalled();
    expect(screen.queryByRole('button', { name: 'Cancel' })).toBeNull();
  });

  it('a credit card needs a limit; an empty bill day is sent as 0 (unknown)', async () => {
    mockParams = { type: 'credit_card' };
    api.createAccount.mockResolvedValue('id-2');
    await render(<NewAccountScreen />);
    expect(screen.queryByLabelText('Initial balance')).toBeNull();
    await fireEvent.changeText(screen.getByLabelText('Name'), 'Travel Card');
    await fireEvent.press(screen.getByRole('button', { name: 'Add Account' }));
    expect(await screen.findByText('Enter the card limit')).toBeTruthy();
    expect(api.createAccount).not.toHaveBeenCalled();
    await typeMoney('Credit limit', '10000000');
    await fireEvent.press(screen.getByRole('button', { name: 'Add Account' }));
    await waitFor(() => expect(api.createAccount).toHaveBeenCalledWith({ name: 'Travel Card', type: 'credit_card', credit_limit: 10000000, bill_day: 0 }));
  });

  it('a new card can start with an amount already spent, not carried over from a typed balance', async () => {
    api.createAccount.mockResolvedValue('id-3');
    await render(<NewAccountScreen />);
    await typeMoney('Initial balance', '5000');
    await fireEvent.press(screen.getByRole('tab', { name: 'Credit Card' }));
    await fireEvent.changeText(screen.getByLabelText('Name'), 'Travel Card');
    await typeMoney('Credit limit', '10000000');
    await typeMoney('Amount spent', '250000');
    await fireEvent.press(screen.getByRole('button', { name: 'Add Account' }));
    await waitFor(() => expect(api.createAccount).toHaveBeenCalledWith({ name: 'Travel Card', type: 'credit_card', credit_limit: 10000000, bill_day: 0, opening_balance: 250000 }));
  });

  it('shows the server answer when the name is already used', async () => {
    api.createAccount.mockRejectedValue(new ApiError(409, 'account_name_taken', 'Account name already used'));
    await render(<NewAccountScreen />);
    await fireEvent.changeText(screen.getByLabelText('Name'), 'Main');
    await fireEvent.press(screen.getByRole('button', { name: 'Add Account' }));
    expect(await screen.findByText('Account name already used')).toBeTruthy();
    expect(mockBack).not.toHaveBeenCalled();
  });
});

describe('Money calculator', () => {
  it('shows the formula above the keys and the result in the field, with dot notation', async () => {
    api.createAccount.mockResolvedValue('id-3');
    await render(<NewAccountScreen />);
    await fireEvent.press(screen.getByRole('button', { name: 'Initial balance' }));
    for (const name of ['1', '000', '000', 'Plus', '2', '5', '0', 'Decimal comma', '5']) await fireEvent.press(screen.getByRole('button', { name }));
    expect(screen.getByTestId('calculator-formula')).toHaveTextContent('1.000.000 + 250,5');
    expect(screen.getByText('Rp 1.000.250,50', { includeHiddenElements: true })).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Done' }));
    expect(screen.queryByRole('button', { name: 'Plus' })).toBeNull();
    await fireEvent.changeText(screen.getByLabelText('Name'), 'Main');
    await fireEvent.press(screen.getByRole('button', { name: 'Add Account' }));
    await waitFor(() => expect(api.createAccount).toHaveBeenCalledWith({ name: 'Main', type: 'bank_account', opening_balance: 1000250.5 }));
  });

  it('cannot finish on a negative amount', async () => {
    await render(<NewAccountScreen />);
    await fireEvent.press(screen.getByRole('button', { name: 'Initial balance' }));
    for (const name of ['5', 'Minus', '9']) await fireEvent.press(screen.getByRole('button', { name }));
    expect(screen.getByText('The amount cannot be negative')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Done' })).toBeDisabled();
  });
});

describe('Calculator for whole numbers', () => {
  it('has no decimal comma and cannot finish on a fraction', async () => {
    api.getSetting.mockResolvedValue({ cycle_start_day: 1, savings_target_amount: 0, savings_target_metrics: 'net_balance', timezone: 'Asia/Jakarta' });
    await render(<SettingsScreen />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Cycle start day' }));
    expect(screen.getByRole('button', { name: 'Decimal comma' })).toBeDisabled();
    for (const name of ['5', 'Divide', '2']) await fireEvent.press(screen.getByRole('button', { name }));
    expect(screen.getByText('Use a whole number')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Done' })).toBeDisabled();
  });
});

describe('Back without history', () => {
  afterEach(() => {
    mockHistory = true;
    mockPath = '/';
  });

  it('goes to the page above when the screen was reloaded or opened from a link', async () => {
    mockHistory = false;
    mockPath = '/account-edit';
    api.listAccounts.mockResolvedValue([]);
    await render(<EditAccountScreen />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Back' }));
    expect(mockReplace).toHaveBeenCalledWith('/accounts');
    expect(mockBack).not.toHaveBeenCalled();
  });
});

describe('Edit Account', () => {
  const card = { id: 'c1', name: 'Card A', type: 'credit_card', target_saving: null, credit_limit: 5_000_000, bill_day: 0, balance: -1_000_000, is_active: true, icon: 'card' };

  it('a card on the Accounts screen opens its editor', async () => {
    api.listAccounts.mockResolvedValue([{ ...card, type: 'bank_account', name: 'Main', id: 'b1' }]);
    await render(<AccountsScreen />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Account Main' }));
    expect(mockPush).toHaveBeenCalledWith('/account-edit?id=b1');
  });

  it('saves only what changed, and stays on the page', async () => {
    mockParams = { id: 'c1' };
    api.listAccounts.mockResolvedValue([card]);
    // As the real one does: the lists are told, and read again.
    api.updateAccount.mockReset().mockImplementation(async () => {
      api.listAccounts.mockResolvedValue([{ ...card, name: 'Visa', icon: 'wallet' }]);
      accountsChanged();
    });
    mockBack.mockClear();
    await render(<EditAccountScreen />);
    expect(await screen.findByText('Rp 1.000.000')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Save changes' })).toBeNull();
    await fireEvent.changeText(screen.getByLabelText('Name'), 'Visa');
    await fireEvent.press(screen.getByRole('button', { name: 'Icon' }));
    await fireEvent.changeText(screen.getByLabelText('Search icons'), 'wallet purse');
    expect(screen.queryByRole('radio', { name: 'Cash icon' })).toBeNull();
    await fireEvent.press(screen.getByRole('radio', { name: 'Wallet icon' }));
    // Gone once it has slid out.
    await waitFor(() => expect(screen.queryByRole('radio', { name: 'Wallet icon' })).toBeNull());
    await fireEvent.press(screen.getByRole('button', { name: 'Save changes' }));
    expect(await screen.findByText('Changes saved.')).toBeTruthy();
    expect(api.updateAccount).toHaveBeenCalledWith('c1', { name: 'Visa', icon: 'wallet' });
    expect(mockBack).not.toHaveBeenCalled();
    expect(api.adjustBalance).not.toHaveBeenCalled();
  });

  it('offers nothing to save until something differs, undoes it, and asks before leaving', async () => {
    mockParams = { id: 'c1' };
    api.listAccounts.mockResolvedValue([card]);
    mockBack.mockClear();
    await render(<EditAccountScreen />);
    await fireEvent.changeText(await screen.findByLabelText('Name'), 'Visa');
    await fireEvent.press(screen.getByRole('button', { name: 'Undo' }));
    expect(screen.queryByRole('button', { name: 'Save changes' })).toBeNull();
    await fireEvent.changeText(screen.getByLabelText('Name'), 'Visa');
    await fireEvent.press(screen.getByRole('button', { name: 'Back' }));
    expect(mockBack).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByRole('button', { name: 'Discard' }));
    expect(mockBack).toHaveBeenCalled();
  });
});

describe('Adjust Balance', () => {
  const card = { id: 'c1', name: 'Card A', type: 'credit_card', target_saving: null, credit_limit: 5_000_000, bill_day: 0, balance: -1_000_000, is_active: true, icon: 'card' };
  const groups = [
    { id: 'g1', name: 'Food', type: 'expense', icon: 'x', categories: [{ id: 'k1', name: 'coffee', is_active: true }] },
    { id: 'g2', name: 'Income', type: 'income', icon: 'x', categories: [{ id: 'k2', name: 'salary', is_active: true }] },
  ];

  beforeEach(() => {
    mockParams = { id: 'c1' };
    api.listAccounts.mockResolvedValue([card]);
    api.listCategories.mockResolvedValue(groups);
    api.getSetting.mockResolvedValue({ timezone: 'Asia/Jakarta' });
  });

  /** A card needs the way of entering picked first. */
  async function typeSpent(keys: string) {
    await fireEvent.press(await screen.findByRole('tab', { name: 'Amount Spent' }));
    await typeMoney('New amount', keys);
  }

  it('a card cannot type an amount before choosing how to enter it, and limit left works backwards from the limit', async () => {
    await render(<AdjustBalanceScreen />);
    expect(await screen.findByRole('button', { name: 'New amount' })).toBeDisabled();
    expect(screen.getByText('Choose a type above')).toBeTruthy();
    await fireEvent.press(screen.getByRole('tab', { name: 'Limit Left' }));
    await typeMoney('New amount', '6000000');
    await fireEvent.press(screen.getByRole('button', { name: 'Save Adjustment' }));
    expect(await screen.findByText('Cannot be more than the card limit')).toBeTruthy();
    await typeMoney('New amount', '3000000');
    expect(screen.getByText('▲ +Rp 1.000.000')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Save Adjustment' }));
    await waitFor(() => expect(mockBack).toHaveBeenCalled());
    expect(api.adjustBalance).toHaveBeenCalledWith('c1', -1_000_000, 'Asia/Jakarta', { category_id: undefined, exclude_from_pnl: true });
  });

  it('opens from Edit Account', async () => {
    await render(<EditAccountScreen />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Adjust balance' }));
    expect(mockPush).toHaveBeenCalledWith('/account-adjust?id=c1');
  });

  it('deletes an account only after confirming, and shows why when it cannot', async () => {
    api.deleteAccount.mockRejectedValueOnce(new ApiError(409, 'account_in_use', 'This account is used by a loan or a recurring bill, change them first')).mockResolvedValue(undefined);
    await render(<EditAccountScreen />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Delete Account' }));
    expect(api.deleteAccount).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByRole('button', { name: 'Delete' }));
    expect(await screen.findByText(/used by a loan or a recurring bill/)).toBeTruthy();
    expect(mockBack).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByRole('button', { name: 'Delete' }));
    await waitFor(() => expect(mockBack).toHaveBeenCalled());
    expect(api.deleteAccount).toHaveBeenLastCalledWith('c1');
  });

  it('sends a typed name and description with the adjustment', async () => {
    await render(<AdjustBalanceScreen />);
    await typeSpent('1200000');
    await fireEvent.changeText(screen.getByLabelText('Name'), ' Late fee ');
    await fireEvent.changeText(screen.getByLabelText('Description'), 'Charged by the bank');
    await fireEvent.press(screen.getByRole('button', { name: 'Save Adjustment' }));
    await waitFor(() => expect(mockBack).toHaveBeenCalled());
    expect(api.adjustBalance).toHaveBeenCalledWith('c1', -200_000, 'Asia/Jakarta', { name: 'Late fee', description: 'Charged by the bank', category_id: undefined, exclude_from_pnl: true });
  });

  it('offers expense categories when a card owes more, and can count the adjustment', async () => {
    await render(<AdjustBalanceScreen />);
    expect(await screen.findByText('Card A')).toBeTruthy();
    expect(screen.getByText('Current amount spent')).toBeTruthy();
    await typeSpent( '1200000');
    expect(screen.getByText('▲ +Rp 200.000')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Category' }));
    expect(screen.queryByRole('button', { name: 'Income' })).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Food' }));
    await fireEvent.press(screen.getByRole('button', { name: 'coffee' }));
    await fireEvent.press(screen.getByRole('switch', { name: 'Hide from calculations' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Save Adjustment' }));
    await waitFor(() => expect(mockBack).toHaveBeenCalled());
    expect(api.adjustBalance).toHaveBeenCalledWith('c1', -200_000, 'Asia/Jakarta', { category_id: 'k1', exclude_from_pnl: false });
  });

  it('drops a category that no longer fits the direction', async () => {
    await render(<AdjustBalanceScreen />);
    await typeSpent( '1200000');
    await fireEvent.press(screen.getByRole('button', { name: 'Category' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Food' }));
    await fireEvent.press(screen.getByRole('button', { name: 'coffee' }));
    await typeSpent( '500000');
    await fireEvent.press(screen.getByRole('button', { name: 'Save Adjustment' }));
    await waitFor(() => expect(mockBack).toHaveBeenCalled());
    expect(api.adjustBalance).toHaveBeenCalledWith('c1', 500_000, 'Asia/Jakarta', { category_id: undefined, exclude_from_pnl: true });
  });
});

describe('Category', () => {
  const groups = [
    { id: 'g1', name: 'Home', type: 'expense', icon: '🏠', color: '#A5D8FF', categories: [{ id: 'c1', name: 'Rent', icon: '🔑', is_active: true }] },
    { id: 'g2', name: 'Work', type: 'income', icon: '💼', color: '#B2F2BB', categories: [{ id: 'c2', name: 'Salary', icon: '💵', is_active: true }] },
  ];
  beforeEach(() => api.listCategories.mockResolvedValue(groups));

  it('lists the groups and categories of the picked type', async () => {
    await render(<CategoriesScreen />);
    expect(await screen.findByText('Rent')).toBeTruthy();
    expect(screen.getByText('🏠')).toBeTruthy();
    expect(screen.getByText('🔑')).toBeTruthy();
    expect(screen.queryByText('Salary')).toBeNull();
    await fireEvent.press(screen.getByRole('tab', { name: 'Income' }));
    expect(screen.getByText('Salary')).toBeTruthy();
    expect(screen.queryByText('Rent')).toBeNull();
  });

  it('opens a group or a category for changes', async () => {
    await render(<CategoriesScreen />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Edit group Home' }));
    expect(mockPush).toHaveBeenLastCalledWith('/manage/group-edit?id=g1');
    await fireEvent.press(screen.getByRole('button', { name: 'Edit category Rent' }));
    expect(mockPush).toHaveBeenLastCalledWith('/manage/category-edit?id=c1');
  });

  it('lists a group\'s categories and opens one for changes', async () => {
    mockParams = { id: 'g1' };
    await render(<EditGroupScreen />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Edit category Rent' }));
    expect(mockPush).toHaveBeenLastCalledWith('/manage/category-edit?id=c1');
    expect(screen.queryByText('Salary')).toBeNull();
  });

  it('deletes a category only after asking again', async () => {
    api.deleteCategory.mockResolvedValue(undefined);
    mockParams = { id: 'c1' };
    await render(<EditCategoryScreen />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Delete Category' }));
    expect(api.deleteCategory).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByRole('button', { name: 'Delete' }));
    expect(api.deleteCategory).toHaveBeenCalledWith('c1');
  });

  it('says why a group cannot be deleted, without asking to delete it', async () => {
    mockParams = { id: 'g1' };
    await render(<EditGroupScreen />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Delete Group' }));
    expect(screen.getByText('Cannot delete yet')).toBeTruthy();
    expect(screen.getByText('Move or delete its categories first')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'OK' }));
    expect(api.deleteGroup).not.toHaveBeenCalled();
  });

  it('saves a group with its new name and color', async () => {
    api.updateGroup.mockResolvedValue(undefined);
    mockParams = { id: 'g1' };
    await render(<EditGroupScreen />);
    await fireEvent.changeText(await screen.findByLabelText('Name'), 'House');
    await fireEvent.press(screen.getByRole('button', { name: 'Change Group Icon' }));
    await fireEvent.press(screen.getByRole('tab', { name: 'Color' }));
    await fireEvent.press(screen.getByRole('radio', { name: 'Deep Pink color' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Close' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Save changes' }));
    expect(api.updateGroup).toHaveBeenCalledWith('g1', { name: 'House', icon: '🏠', color: '#F783AC' });
    await waitFor(() => expect(mockBack).toHaveBeenCalled());
  });

  it('saves a category, and shows a taken name on the field', async () => {
    const { ApiError } = jest.requireActual('@/api');
    api.updateCategory.mockRejectedValueOnce(new ApiError(409, 'category_name_taken', 'Category name already used')).mockResolvedValue(undefined);
    mockParams = { id: 'c1' };
    await render(<EditCategoryScreen />);
    expect(screen.queryByRole('button', { name: 'Save changes' })).toBeNull();
    await fireEvent.changeText(await screen.findByLabelText('Name'), 'Fees');
    await fireEvent.press(screen.getByRole('button', { name: 'Save changes' }));
    expect(await screen.findByText('Category name already used')).toBeTruthy();
    await fireEvent.changeText(screen.getByLabelText('Name'), 'Lease');
    await fireEvent.press(screen.getByRole('button', { name: 'Change Category Icon' }));
    await fireEvent.changeText(screen.getByLabelText('Search icons'), 'paw');
    expect(screen.queryByRole('radio', { name: 'Category Icon 🚗' })).toBeNull();
    await fireEvent.press(screen.getByRole('radio', { name: 'Category Icon 🐾' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Save changes' }));
    expect(api.updateCategory).toHaveBeenLastCalledWith('c1', { name: 'Lease', icon: '🐾', group_id: 'g1' });
  });

  it('adds a category to a new group, and does not make the group twice on retry', async () => {
    const { ApiError } = jest.requireActual('@/api');
    api.createGroup.mockResolvedValue('g9');
    api.createCategory.mockRejectedValueOnce(new ApiError(409, 'name_taken', 'Category name already used')).mockResolvedValue('c9');
    mockParams = { type: 'expense' };
    await render(<NewCategoryScreen />);
    await fireEvent.changeText(screen.getByLabelText('Name'), 'Rent');
    await fireEvent.press(screen.getByRole('button', { name: 'Group' }));
    await fireEvent.changeText(screen.getByLabelText('Search groups'), 'zzz');
    expect(screen.getByText('No groups found')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Home' })).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: '+ New group' }));
    await fireEvent.changeText(screen.getByLabelText('Group name'), 'Garden');
    await fireEvent.press(screen.getByRole('button', { name: 'Add Category' }));
    expect(await screen.findByText('Category name already used')).toBeTruthy();
    await fireEvent.changeText(screen.getByLabelText('Name'), 'Plants');
    await fireEvent.press(screen.getByRole('button', { name: 'Change Category Icon' }));
    await fireEvent.changeText(screen.getByLabelText('Search icons'), 'paw');
    expect(screen.queryByRole('radio', { name: 'Category Icon 🚗' })).toBeNull();
    await fireEvent.press(screen.getByRole('radio', { name: 'Category Icon 🐾' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Add Category' }));
    expect(api.createGroup).toHaveBeenCalledTimes(1);
    expect(api.createGroup).toHaveBeenCalledWith({ name: 'Garden', type: 'expense', icon: '📦', color: '#E9ECEF' });
    expect(api.createCategory).toHaveBeenLastCalledWith({ group_id: 'g9', name: 'Plants', icon: '🐾' });
  });
});
