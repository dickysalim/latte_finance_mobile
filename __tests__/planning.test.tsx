import { resetCycle } from '@/lib/cycleStore';
import { formatRupiahShort } from '@/lib/money';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { ApiError } from '@/api';
import BudgetAdjustScreen from '@/app/manage/budget-adjust';
import BudgetDetailScreen from '@/app/manage/budget-detail';
import BudgetFormScreen from '@/app/manage/budget-form';
import BudgetsScreen from '@/app/manage/budgets';
import CardBillsScreen from '@/app/manage/cc-bills';
import LendBorrowFormScreen from '@/app/manage/lend-borrow-form';
import LendBorrowScreen from '@/app/manage/lend-borrow';
import LoanFormScreen from '@/app/manage/loan-form';
import LoansScreen from '@/app/manage/loans';
import PayScreen from '@/app/manage/pay';
import RecurringScreen from '@/app/manage/recurring';

const mockPush = jest.fn();
const mockBack = jest.fn();
let mockParams: Record<string, string> = {};
jest.mock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default);
jest.mock('expo-router', () => ({
  ...jest.requireActual('expo-router'),
  useRouter: () => ({ push: mockPush, back: mockBack, replace: jest.fn(), dismissTo: jest.fn(), canGoBack: () => true }),
  usePathname: () => '/',
  // There is no navigator around a screen drawn on its own.
  useNavigation: () => ({ dispatch: jest.fn() }),
  usePreventRemove: () => {},
  useLocalSearchParams: () => mockParams,
  // The month picker asks for focus, which needs a navigator.
  useFocusEffect: () => {},
}));
jest.mock('expo-secure-store', () => ({}));
jest.mock('@/api', () => ({
  ...jest.requireActual('@/api'),
  listRecurring: jest.fn(),
  listLoans: jest.fn(),
  listCardBills: jest.fn(),
  listBudgets: jest.fn(),
  listAccounts: jest.fn(),
  listCategories: jest.fn(),
  getSetting: jest.fn(),
  createLoan: jest.fn(),
  updateLoan: jest.fn(),
  createBudget: jest.fn(),
  updateBudget: jest.fn(),
  budgetHistory: jest.fn(),
  adjustBudget: jest.fn(),
  payRecurring: jest.fn(),
  listLendBorrow: jest.fn(),
  createLendBorrow: jest.fn(),
  deleteLendBorrow: jest.fn(),
  writeOffLendBorrow: jest.fn(),
  reopenLendBorrow: jest.fn(),
}));
const api = jest.requireMock('@/api') as Record<string, jest.Mock>;

const target = { category_name: 'Rent', category_icon: '🏠', color: '#A5D8FF', account_name: 'Bank' };
const rent = { ...target, id: 'r1', name: 'Rent', description: '', kind: 'expense', amount: 0, recurring_day: 5, category_id: 'c1', account_id: 'a1', auto_settle: false, due_date: '2026-12-05', paid: false, state: 'active', overdue: false, start_date: '2026-01-01', end_date: null };
const loan = { ...target, id: 'l1', name: 'Car', category_id: 'c1', account_id: 'a1', monthly_payment_amount: 2000, total_terms: 12, terms_paid: 12, terms_left: 0, payment_day: 10, finish_date: '2027-01-10', due_date: '2026-12-10', paid: false, terms_missed: 0, paid_amount: 24000 };

beforeEach(() => resetCycle());

beforeEach(() => {
  jest.clearAllMocks();
  mockParams = {};
  api.getSetting.mockResolvedValue({ timezone: 'Asia/Jakarta', cycle_start_day: 1 });
  api.listAccounts.mockResolvedValue([{ id: 'a1', name: 'Bank', type: 'bank_account', icon: 'bank' }]);
  api.listCategories.mockResolvedValue([{ id: 'g1', name: 'Home', type: 'expense', icon: '🏠', color: '#A5D8FF', categories: [{ id: 'c1', name: 'Rent', icon: '🏠', is_active: true }] }]);
});

describe('Planning lists', () => {
  it('shows a due recurring bill with a Pay button', async () => {
    api.listRecurring.mockResolvedValue([rent]);
    await render(<RecurringScreen />);
    expect(await screen.findByText('Due 5 Dec 2026')).toBeTruthy();
    expect(screen.getByText('Varies')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Pay Rent' }));
    expect(mockPush).toHaveBeenCalledWith('/manage/pay?kind=recurring&id=r1');
  });

  it('marks automatic ones, warns on an overdue one, and adds up what is still open', async () => {
    api.listRecurring.mockResolvedValue([
      { ...rent, auto_settle: true, overdue: true, amount: 300 },
      { ...rent, id: 'r2', name: 'Salary', kind: 'income', amount: 900 },
      { ...rent, id: 'r3', name: 'Power', average_amount: 120 },
      { ...rent, id: 'r4', name: 'Gym', amount: 50, paid: true },
    ]);
    await render(<RecurringScreen />);
    expect(await screen.findByText('⚠ Overdue since 5 Dec 2026 · Auto')).toBeTruthy();
    expect(screen.getByText('1 overdue')).toBeTruthy();
    // What was paid is not still to pay; a varying one counts at its average.
    expect(screen.getByText('Rp 420')).toBeTruthy();
    expect(screen.getByText(/est\./)).toBeTruthy();
    expect(screen.getByText('SETTLED')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Pay Gym' })).toBeNull();
  });

  it('switches the account picker between Balance, Saving and Credit Card', async () => {
    mockParams = { kind: 'recurring', id: 'r1' };
    api.listRecurring.mockResolvedValue([rent]);
    api.listAccounts.mockResolvedValue([
      { id: 'a1', name: 'Bank', type: 'bank_account', icon: 'bank', balance: 1500 },
      { id: 'a2', name: 'Holiday', type: 'saving_account', icon: 'bank', balance: 0 },
      { id: 'a3', name: 'Visa', type: 'credit_card', icon: 'card', balance: -750, credit_limit: 5000 },
    ]);
    await render(<PayScreen />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Pay from' }));
    expect(screen.getByRole('tab', { name: 'Balance', selected: true })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Visa' })).toBeNull();
    expect(screen.getByText('Rp 1.500')).toBeTruthy();
    await fireEvent.press(screen.getByRole('tab', { name: 'Credit Card' }));
    expect(screen.getByRole('button', { name: 'Visa' })).toBeTruthy();
    expect(screen.getByText('Rp 750')).toBeTruthy();
    expect(screen.getByText('Limit Rp 5.000')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Bank' })).toBeNull();
    await fireEvent.press(screen.getByRole('tab', { name: 'Saving' }));
    expect(screen.getByRole('button', { name: 'Holiday' })).toBeTruthy();
  });

  it('warns when a payment brings a card near its limit, harder when past it, and still lets it through', async () => {
    mockParams = { kind: 'recurring', id: 'r1' };
    api.listRecurring.mockResolvedValue([{ ...rent, account_id: 'a3', amount: 100 }]);
    api.listAccounts.mockResolvedValue([{ id: 'a3', name: 'Visa', type: 'credit_card', icon: 'card', balance: -750, credit_limit: 1000 }]);
    api.payRecurring.mockResolvedValue(undefined);
    await render(<PayScreen />);
    expect(await screen.findByText('⚠ This brings Visa close to its limit: Rp 850 of Rp 1.000.')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Amount (Rp)' }));
    for (const name of ['5', '0', '0']) await fireEvent.press(screen.getByRole('button', { name }));
    await fireEvent.press(screen.getByRole('button', { name: 'Done' }));
    expect(screen.getByText('⚠ Over the limit! This takes Visa Rp 250 past its limit of Rp 1.000.')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Confirm' }));
    await waitFor(() => expect(api.payRecurring).toHaveBeenCalledWith('r1', expect.objectContaining({ amount: 500, account_id: 'a3' })));
  });

  it('says when a recurring starts later or has ended, with no Pay button', async () => {
    api.listRecurring.mockResolvedValue([
      { ...rent, id: 'r2', name: 'Later', state: 'upcoming', start_date: '2027-01-01' },
      { ...rent, id: 'r3', name: 'Old', state: 'ended', end_date: '2026-10-31' },
    ]);
    await render(<RecurringScreen />);
    expect(await screen.findByText('No active recurring.')).toBeTruthy();
    await fireEvent.press(screen.getByRole('tab', { name: 'Inactive' }));
    expect(screen.getByText('Starts 1 Jan 2027')).toBeTruthy();
    expect(screen.getByText('Not started')).toBeTruthy();
    expect(screen.getByText('Ended')).toBeTruthy();
    expect(screen.getByText('Ended 31 Oct 2026')).toBeTruthy();
    expect(screen.queryByRole('button', { name: /^Pay / })).toBeNull();
  });

  it('files a finished loan apart, stamps a settled bill, and says when a budget is passed', async () => {
    // The bills page opens on the current cycle: hold today in the bill's own month.
    jest.useFakeTimers({ now: new Date('2026-11-20T05:00:00Z'), advanceTimers: true });
    api.listLoans.mockResolvedValue([loan]);
    await render(<LoansScreen />);
    expect(await screen.findByText('No ongoing loans.')).toBeTruthy();
    await fireEvent.press(screen.getByRole('tab', { name: 'Finished' }));
    expect(screen.getByText('Fully paid')).toBeTruthy();
    expect(screen.getByText('FINISHED')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Pay Car' })).toBeNull();

    api.listCardBills.mockResolvedValue([{ id: 'b1', account_id: 'a2', account_name: 'Visa', date: '2026-11-15', amount: 100, minimum_payment: 0, paid: 100, remaining: 0, settled: true }]);
    await render(<CardBillsScreen />);
    expect(await screen.findByText('Paid in full')).toBeTruthy();
    expect(screen.getByText('SETTLED')).toBeTruthy();

    api.listBudgets.mockResolvedValue([{ id: 'u1', category_id: 'c1', group_id: null, period_type: 'monthly_cycle', amount: 100, cycle_amount: 100, adjusted: false, spent: 150, remaining: -50, state: 'active', start_date: '2026-11-01', end_date: null, target_name: 'Rent', target_icon: '🏠', color: '#A5D8FF' }]);
    await render(<BudgetsScreen />);
    expect(await screen.findByText('Over')).toBeTruthy();
    expect(screen.getByText('150%')).toBeTruthy();
    expect(screen.getByText('Every month · from Nov 2026')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Adjust Rent' }));
    expect(mockPush).toHaveBeenCalledWith('/manage/budget-adjust?id=u1');
    jest.useRealTimers();
  });

  it('shows how far a loan is, and when it is due, missed or paid this cycle', async () => {
    const open = { ...loan, terms_paid: 3, terms_left: 9, paid_amount: 6000 };
    api.listLoans.mockResolvedValue([open, { ...open, id: 'l2', name: 'House', terms_missed: 2 }, { ...open, id: 'l3', name: 'Phone', paid: true }]);
    await render(<LoansScreen />);
    expect(await screen.findByText('Due 10 Dec 2026')).toBeTruthy();
    expect(screen.getAllByText('3 of 12 terms paid')).toHaveLength(3);
    expect(screen.getAllByText('25%')).toHaveLength(3);
    expect(screen.getByText('Missed since 10 Dec 2026')).toBeTruthy();
    expect(screen.getByText('2 terms missed')).toBeTruthy();
    expect(screen.getByText('Paid this cycle · next 10 Dec 2026')).toBeTruthy();
    // Settled this cycle: stamped, and paying ahead is offered on its own page.
    expect(screen.queryByRole('button', { name: 'Pay Phone' })).toBeNull();
    // Two terms missed count twice towards this cycle; the settled one not at all.
    expect(screen.getByText('Rp 6.000')).toBeTruthy();
  });

  it('shows a card bill as due 14 days after its statement', async () => {
    const bill = { id: 'b1', account_id: 'a2', account_name: 'Visa', date: '2026-12-25', amount: 300, minimum_payment: 50, paid: 0, remaining: 300, settled: false };
    api.listCardBills.mockResolvedValue([bill, { ...bill, id: 'b2', date: '2026-11-15', minimum_payment: 0, paid: 100, remaining: 200 }]);
    jest.useFakeTimers({ now: new Date('2026-11-28T05:00:00Z'), doNotFake: ['setImmediate', 'nextTick', 'queueMicrotask'] });
    await render(<CardBillsScreen />);
    // The current cycle is shown first. The picker reaches ahead as far as the latest bill falls due, no further.
    expect(await screen.findByText('Due 29 Nov 2026')).toBeTruthy();
    expect(screen.queryByText('Due 8 Jan 2027')).toBeNull();
    expect(screen.getByText('Due 1 Nov 2026 to 30 Nov 2026')).toBeTruthy();
    expect(screen.getByText('Still to pay')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Pay Visa 15 Nov 2026' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Month February 2027' })).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Month January 2027' }));
    expect(screen.getByText('Due 8 Jan 2027')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Next month' }).props.accessibilityState.disabled).toBe(true);
    jest.useRealTimers();
  });

  it('marks a card bill minimum paid, past due or paid in full', async () => {
    const bill = { id: 'b1', account_id: 'a2', account_name: 'Visa', date: '2026-11-01', amount: 300, minimum_payment: 50, paid: 0, remaining: 300, settled: false };
    api.listCardBills.mockResolvedValue([bill, { ...bill, id: 'b2', paid: 50, remaining: 250 }, { ...bill, id: 'b3', paid: 300, remaining: 0, settled: true }]);
    jest.useFakeTimers({ now: new Date('2026-11-28T05:00:00Z'), doNotFake: ['setImmediate', 'nextTick', 'queueMicrotask'] });
    await render(<CardBillsScreen />);
    expect(await screen.findByText('Past due since 15 Nov 2026')).toBeTruthy();
    expect(screen.getByText('Minimum paid')).toBeTruthy();
    expect(screen.getByText('Paid in full')).toBeTruthy();
    expect(screen.getByText('1 past due')).toBeTruthy();
    expect(screen.getAllByText('Minimum Rp 50')).toHaveLength(3);
    expect(screen.getAllByTestId('progress-mark')).toHaveLength(3);
    expect(screen.getAllByRole('button', { name: /^Pay / })).toHaveLength(2);
    jest.useRealTimers();
  });

  it('cuts a billion or more short, never rounding up', () => {
    expect(formatRupiahShort(999_999_999)).toBe('Rp 999.999.999');
    expect(formatRupiahShort(1_000_000_000)).toBe('Rp 1 B');
    expect(formatRupiahShort(1_259_999_999)).toBe('Rp 1,25 B');
    expect(formatRupiahShort(2_500_000_000_000)).toBe('Rp 2.500 B');
  });

  it('says when a list is empty', async () => {
    api.listBudgets.mockResolvedValue([]);
    await render(<BudgetsScreen />);
    expect(await screen.findByText(/No budgets yet/)).toBeTruthy();
  });
});

describe('Planning forms', () => {
  it('asks for what is missing before saving a loan or a budget', async () => {
    await render(<LoanFormScreen />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Add Loan' }));
    expect(screen.getByText('Enter the monthly payment')).toBeTruthy();
    expect(screen.getByText('Enter a day from 1 to 31')).toBeTruthy();
    expect(screen.queryByText('First payment date')).toBeNull();
    expect(api.createLoan).not.toHaveBeenCalled();

    await render(<BudgetFormScreen />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Add Budget' }));
    expect(screen.getByText('Choose a group')).toBeTruthy();
    expect(screen.getByText('Enter the budget amount')).toBeTruthy();
    expect(api.createBudget).not.toHaveBeenCalled();
  });

  it('sets a monthly budget by start and end cycle, and a date range by date', async () => {
    jest.useFakeTimers({ now: new Date('2026-11-28T05:00:00Z'), doNotFake: ['setImmediate', 'nextTick', 'queueMicrotask'] });
    api.getSetting.mockResolvedValue({ timezone: 'Asia/Jakarta', cycle_start_day: 25 });
    await render(<BudgetFormScreen />);
    expect(await screen.findByRole('button', { name: 'Start cycle' })).toBeTruthy();
    // The cycle of 28 Nov starts on 25 Nov, ends in December and is named after it.
    expect(screen.getByText('From 25 Nov 2026. Repeats until you end it.')).toBeTruthy();
    expect(screen.getByText('Dec 2026')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Start date' })).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Repeats' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Date range' }));
    expect(screen.getByRole('button', { name: 'Start date' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Start cycle' })).toBeNull();
    jest.useRealTimers();
  });

  it('shows a budget cycle by cycle on the page that changes it', async () => {
    const budget = { id: 'u1', category_id: null, group_id: 'g1', period_type: 'monthly_cycle', amount: 100, cycle_amount: 150, adjusted: true, paid_offset: 0, spent: 40, remaining: 110, state: 'active', start_date: '2026-10-01', end_date: null, target_name: 'Home', target_icon: '🏠', color: '#A5D8FF' };
    const month = { cycle_month: '2026-11-01', start: '2026-11-01', end: '2026-11-30', current: true, amount: 150, adjusted: true, spent: 40 };
    mockParams = { id: 'u1' };
    api.listBudgets.mockResolvedValue([budget]);
    api.budgetHistory.mockResolvedValue([month, { ...month, cycle_month: '2026-10-01', current: false, amount: 100, adjusted: false, spent: 130 }]);
    api.updateBudget.mockResolvedValue(undefined);
    await render(<BudgetDetailScreen />);
    expect(await screen.findByText('Nov 2026')).toBeTruthy();
    expect(screen.getByText('Rp 110 left')).toBeTruthy();
    expect(screen.getByText('Over by Rp 30')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Adjust This Cycle Home' }));
    expect(mockPush).toHaveBeenCalledWith('/manage/budget-adjust?id=u1');
    expect(screen.queryByRole('button', { name: 'Save changes' })).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Amount' }));
    for (const name of ['2', '0', '0', 'Done']) await fireEvent.press(screen.getByRole('button', { name }));
    await fireEvent.press(screen.getByRole('button', { name: 'Save changes' }));
    await waitFor(() => expect(api.updateBudget).toHaveBeenCalledWith('u1', { amount: 200 }));

    await render(<BudgetAdjustScreen />);
    expect(await screen.findByText('Normally Rp 100. The next cycle returns to it.')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Back to Normal Amount' }));
    await waitFor(() => expect(api.adjustBudget).toHaveBeenCalledWith('u1', null));
  });

  it('ends a running budget, only reads an ended one, and deletes only one that is not running', async () => {
    jest.useFakeTimers({ now: new Date('2026-11-28T05:00:00Z'), doNotFake: ['setImmediate', 'nextTick', 'queueMicrotask'] });
    const budget = { id: 'u1', category_id: null, group_id: 'g1', period_type: 'monthly_cycle', amount: 100, cycle_amount: 100, adjusted: false, paid_offset: 0, spent: 40, remaining: 60, state: 'active', start_date: '2026-10-01', end_date: null, target_name: 'Home', target_icon: '🏠', color: '#A5D8FF' };
    mockParams = { id: 'u1' };
    api.listBudgets.mockResolvedValue([budget]);
    api.budgetHistory.mockResolvedValue([]);
    const running = await render(<BudgetDetailScreen />);
    expect(screen.queryByRole('button', { name: 'Delete Budget' })).toBeNull();
    await fireEvent.press(await screen.findByRole('button', { name: 'End Budget' }));
    expect(screen.getByText(/Nov 2026 becomes its last cycle, ending 30 Nov 2026/)).toBeTruthy();
    await fireEvent.press(screen.getAllByRole('button', { name: 'End Budget' }).at(-1)!);
    await waitFor(() => expect(api.updateBudget).toHaveBeenCalledWith('u1', { end_date: '2026-11-30' }));
    await running.unmount();

    api.listBudgets.mockResolvedValue([{ ...budget, state: 'ended', end_date: '2026-10-31' }]);
    await render(<BudgetDetailScreen />);
    expect(await screen.findByText('Ended. It cannot be changed.')).toBeTruthy();
    expect(screen.getByText('KEPT')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Delete Budget' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Amount' })).toBeNull();
    jest.useRealTimers();
  });

  it('works out when a new loan started from what is paid', async () => {
    jest.useFakeTimers({ now: new Date('2026-11-28T05:00:00Z') });
    api.listAccounts.mockResolvedValue([]);
    api.listCategories.mockResolvedValue([]);
    await render(<LoanFormScreen />);
    // Numbers are typed on the app's calculator.
    const type = async (field: string, digits: string) => {
      await fireEvent.press(await screen.findByRole('button', { name: field }));
      for (const name of digits) await fireEvent.press(screen.getByRole('button', { name }));
      await fireEvent.press(screen.getByRole('button', { name: 'Done' }));
    };
    await type('Due day', '9');
    await type('Total terms', '60');
    await type('Already paid', '23');
    // The 9th has gone by, so December is assumed until another month is named.
    const shown = (name: string) => screen.getByRole('button', { name }).props.accessibilityValue.text;
    expect(shown('First tracked payment')).toBe('Dec 2026');
    expect(screen.getByText('9 Jan 2025')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'First tracked payment' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Sep 2026' }));
    expect(screen.getByText('9 Oct 2024')).toBeTruthy();
    jest.useRealTimers();
  });

  it('keeps the first tracked month of a saved loan as it is paid', async () => {
    mockParams = { id: 'l1' };
    api.listAccounts.mockResolvedValue([]);
    api.listCategories.mockResolvedValue([]);
    api.listLoans.mockResolvedValue([{ ...loan, total_terms: 60, terms_paid_offset: 23, terms_paid: 25, terms_left: 35, payment_day: 9, start_date: '2025-01-09' }]);
    api.updateLoan.mockResolvedValue(undefined);
    await render(<LoanFormScreen />);
    const shown = (name: string) => screen.getByRole('button', { name }).props.accessibilityValue.text;
    await screen.findByRole('button', { name: 'First tracked payment' });
    expect(shown('First tracked payment')).toBe('Dec 2026');
    expect(screen.getByText('9 Jan 2025')).toBeTruthy();
    await fireEvent.changeText(screen.getByLabelText('Loan name'), 'Van');
    await fireEvent.press(screen.getByRole('button', { name: 'Save changes' }));
    await waitFor(() => expect(api.updateLoan).toHaveBeenCalledWith('l1', expect.objectContaining({ next_due: '2027-02-09' })));
  });

  it('pays a bill that varies once an amount is in, and shows a refusal', async () => {
    mockParams = { kind: 'recurring', id: 'r1' };
    api.listRecurring.mockResolvedValue([{ ...rent, amount: 500 }]);
    api.payRecurring.mockRejectedValueOnce(new ApiError(409, 'recurring_paid', 'Already paid this cycle')).mockResolvedValue(undefined);
    await render(<PayScreen />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Confirm' }));
    expect(await screen.findByText('Already paid this cycle')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Confirm' }));
    await waitFor(() => expect(mockBack).toHaveBeenCalled());
    expect(api.payRecurring).toHaveBeenLastCalledWith('r1', { amount: 500, date: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/), account_id: 'a1' });
  });
});

const owed = { id: 'd1', direction: 'lend', name: 'Car repair', person_name: 'Bob', description: '', amount: 1000, date: '2026-11-01', due_date: null, paid_offset: 0, account_id: 'a1', account_name: 'Bank', closed_date: null, paid: 0, remaining: 1000, state: 'open', overdue: false, recorded: true, payments: [] as object[] };

describe('Lend & Borrow', () => {
  it('lists ongoing ones with a button to take a payment, and the rest under Finished', async () => {
    api.listLendBorrow.mockResolvedValue([owed, { ...owed, id: 'd2', name: 'Old', state: 'written_off', closed_date: '2026-10-02' }]);
    await render(<LendBorrowScreen />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Receive Car repair' }));
    expect(mockPush).toHaveBeenCalledWith('/manage/pay?kind=debt&id=d1');
    expect(screen.queryByText('Old')).toBeNull();
    expect(screen.getByText('Still to receive')).toBeTruthy();
    await fireEvent.press(screen.getByRole('tab', { name: 'Finished' }));
    expect(screen.getByText('Written off 2 Oct 2026')).toBeTruthy();
    expect(screen.getByText('WRITTEN OFF')).toBeTruthy();
  });

  it('only reads a written off one, with Reopen', async () => {
    mockParams = { id: 'd1' };
    api.listLendBorrow.mockResolvedValue([{ ...owed, state: 'written_off', closed_date: '2026-11-02' }]);
    api.reopenLendBorrow.mockResolvedValue(undefined);
    await render(<LendBorrowFormScreen />);
    expect(await screen.findByText('Written off. Reopen it to change it.')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Reopen' }));
    expect(api.reopenLendBorrow).toHaveBeenCalledWith('d1');
    expect(screen.queryByRole('button', { name: 'Amount' })).toBeNull();
  });

  it('adds one that moves the balance unless switched off', async () => {
    await render(<LendBorrowFormScreen />);
    await fireEvent.press(await screen.findByRole('tab', { name: 'Borrowed' }));
    expect(screen.queryByRole('button', { name: 'Already paid back' })).toBeNull();
    await fireEvent.press(screen.getByRole('switch', { name: 'Add it to the account balance' }));
    expect(screen.getByRole('button', { name: 'Already paid back' })).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Add Borrow' }));
    expect(await screen.findByRole('button', { name: 'Amount' })).toBeTruthy();
    expect(screen.getByText('Enter the amount')).toBeTruthy();
    expect(api.createLendBorrow).not.toHaveBeenCalled();
  });

  it('writes off, and allows Delete only while nothing is paid back', async () => {
    mockParams = { id: 'd1' };
    api.listLendBorrow.mockResolvedValue([{ ...owed, payments: [{ id: 'p1', date: '2026-11-03', amount: 100, account_name: 'Bank' }] }]);
    await render(<LendBorrowFormScreen />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Write Off' }));
    expect(screen.queryByRole('button', { name: 'Delete' })).toBeNull();
    expect(screen.getByText(/No balance changes/)).toBeTruthy();
  });
});
