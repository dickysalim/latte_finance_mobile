import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { ApiError } from '@/api';
import BudgetFormScreen from '@/app/manage/budget-form';
import BudgetsScreen from '@/app/manage/budgets';
import CardBillsScreen from '@/app/manage/cc-bills';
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
  useRouter: () => ({ push: mockPush, back: mockBack, replace: jest.fn(), canGoBack: () => true }),
  useLocalSearchParams: () => mockParams,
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
  createBudget: jest.fn(),
  payRecurring: jest.fn(),
}));
const api = jest.requireMock('@/api') as Record<string, jest.Mock>;

const target = { category_name: 'Rent', category_icon: '🏠', color: '#A5D8FF', account_name: 'Bank' };
const rent = { ...target, id: 'r1', name: 'Rent', description: '', kind: 'expense', amount: 0, recurring_day: 5, category_id: 'c1', account_id: 'a1', auto_debit: false, due_date: '2026-12-05', paid: false };
const loan = { ...target, id: 'l1', name: 'Car', category_id: 'c1', account_id: 'a1', monthly_payment_amount: 2000, total_terms: 12, terms_paid: 12, terms_left: 0, payment_day: 10, finish_date: '2027-01-10' };

beforeEach(() => {
  jest.clearAllMocks();
  mockParams = {};
  api.getSetting.mockResolvedValue({ timezone: 'Asia/Jakarta' });
  api.listAccounts.mockResolvedValue([{ id: 'a1', name: 'Bank', type: 'bank_account', icon: 'bank' }]);
  api.listCategories.mockResolvedValue([{ id: 'g1', name: 'Home', type: 'expense', icon: '🏠', color: '#A5D8FF', categories: [{ id: 'c1', name: 'Rent', icon: '🏠', is_active: true }] }]);
});

describe('Planning lists', () => {
  it('shows a due recurring bill with a Pay button', async () => {
    api.listRecurring.mockResolvedValue([rent]);
    await render(<RecurringScreen />);
    expect(await screen.findByText('Due 5 December 2026')).toBeTruthy();
    expect(screen.getByText('Varies')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Pay Rent' }));
    expect(mockPush).toHaveBeenCalledWith('/manage/pay?kind=recurring&id=r1');
  });

  it('has no Pay button on a finished loan or a settled bill, and says when a budget is passed', async () => {
    api.listLoans.mockResolvedValue([loan]);
    await render(<LoansScreen />);
    expect(await screen.findByText('Fully paid')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Pay Car' })).toBeNull();

    api.listCardBills.mockResolvedValue([{ id: 'b1', account_id: 'a2', account_name: 'Visa', date: '2026-11-15', amount: 100, minimum_payment: 0, paid: 100, remaining: 0, settled: true }]);
    await render(<CardBillsScreen />);
    expect(await screen.findByText('Settled')).toBeTruthy();

    api.listBudgets.mockResolvedValue([{ id: 'u1', category_id: 'c1', group_id: null, period_type: 'monthly_cycle', amount: 100, spent: 150, remaining: -50, target_name: 'Rent', target_icon: '🏠', color: '#A5D8FF' }]);
    await render(<BudgetsScreen />);
    expect(await screen.findByText('Spent Rp 150 · over by Rp 50')).toBeTruthy();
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
    expect(api.createLoan).not.toHaveBeenCalled();

    await render(<BudgetFormScreen />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Add Budget' }));
    expect(screen.getByText('Choose a category')).toBeTruthy();
    expect(api.createBudget).not.toHaveBeenCalled();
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
    expect(api.payRecurring).toHaveBeenLastCalledWith('r1', { amount: 500, date: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/) });
  });
});
