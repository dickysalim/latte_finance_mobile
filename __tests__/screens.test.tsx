import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { ApiError } from '@/api';
import HomeScreen from '@/app/(tabs)/index';
import ConfigScreen from '@/app/(tabs)/config';
import AccountsScreen from '@/app/(tabs)/accounts';
import NewAccountScreen from '@/app/account-new';
import HouseholdScreen from '@/app/(tabs)/household';
import SolmsChatScreen from '@/app/solms-chat';
import ManageSectionScreen from '@/app/manage/[section]';
import LoginScreen from '@/app/login';
import SignupScreen from '@/app/signup';

const mockReload = jest.fn();
const mockSignOut = jest.fn();
let mockMe: unknown = null;

jest.mock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default);
jest.mock('@/auth/provider', () => ({
  useAuth: () => ({ me: mockMe, reload: mockReload, signOut: mockSignOut, status: 'ready' }),
}));
const mockPush = jest.fn();
const mockBack = jest.fn();
let mockParams: Record<string, string> = {};
jest.mock('expo-router', () => ({
  ...jest.requireActual('expo-router'),
  useRouter: () => ({ push: mockPush, back: mockBack, replace: jest.fn() }),
  useLocalSearchParams: () => mockParams,
  useFocusEffect: () => {},
}));
jest.mock('expo-secure-store', () => ({}));
jest.mock('@/api', () => {
  const actual = jest.requireActual('@/api');
  return { ...actual, login: jest.fn(), googleLogin: jest.fn(), resendVerification: jest.fn(), signUp: jest.fn(), listAccounts: jest.fn(), createAccount: jest.fn() };
});

const api = jest.requireMock('@/api') as { login: jest.Mock; resendVerification: jest.Mock; signUp: jest.Mock; listAccounts: jest.Mock; createAccount: jest.Mock };

beforeEach(() => {
  jest.clearAllMocks();
  mockMe = null;
  mockParams = {};
});

describe('Home', () => {
  it('shows no household name, the bell, the net balance with its change and an empty list, and no greeting', async () => {
    mockMe = { name: 'anne-marie de vries', household_owner_name: 'alice smith' };
    await render(<HomeScreen />);
    expect(screen.queryByText(/^Good (morning|afternoon|evening)/)).toBeNull();
    expect(screen.getByLabelText('Notifications')).toBeTruthy();
    expect(screen.queryByText("Alice Smith's household")).toBeNull();
    expect(screen.getByText('Net Balance')).toBeTruthy();
    expect(screen.getByText('Rp 48.250.000')).toBeTruthy();
    expect(screen.getByText('▲ +Rp 3.120.000')).toBeTruthy();
    expect(screen.getByText('compared to last month')).toBeTruthy();
    expect(screen.getByText('Recent Transactions')).toBeTruthy();
    expect(screen.getByText('No transactions yet')).toBeTruthy();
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

describe('Home month slider', () => {
  const selectedMonth = () =>
    screen.getAllByRole('button', { name: /^Month / }).findIndex((b) => b.props.accessibilityState.selected);

  it('starts on the current month, steps with the arrows, jumps by tapping a month, and stops at the ends', async () => {
    mockMe = { name: 'alice', household_owner_name: 'alice' };
    await render(<HomeScreen />);
    expect(screen.getAllByRole('button', { name: /^Month / })).toHaveLength(12);
    expect(selectedMonth()).toBe(11);
    expect(screen.getByText('Rp 48.250.000')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Next month' }).props.accessibilityState.disabled).toBe(true);

    await fireEvent.press(screen.getByRole('button', { name: 'Previous month' }));
    expect(selectedMonth()).toBe(10);
    expect(screen.getByText('Rp 45.850.000')).toBeTruthy();
    expect(screen.getByText('▲ +Rp 2.720.000')).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: 'Next month' }));
    expect(screen.getByText('Rp 48.250.000')).toBeTruthy();

    await fireEvent.press(screen.getAllByRole('button', { name: /^Month / })[0]);
    expect(selectedMonth()).toBe(0);
    expect(screen.getByRole('button', { name: 'Previous month' }).props.accessibilityState.disabled).toBe(true);
  });
});

describe('Config', () => {
  it('shows name, username, email and household, and logs out', async () => {
    mockMe = { name: 'anne-marie de vries', username: 'anne.marie', email: 'anne@example.com', household_owner_name: 'alice smith' };
    await render(<ConfigScreen />);
    expect(screen.getByText('Anne-Marie De Vries')).toBeTruthy();
    expect(screen.getByText('@anne.marie')).toBeTruthy();
    expect(screen.getByText('anne@example.com')).toBeTruthy();
    expect(screen.getByText("Alice Smith's household")).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Log out' }));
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
  it('lists the five choices and opens the one pressed', async () => {
    await render(<HouseholdScreen />);
    for (const name of ['Recurring', 'Debts & Loan', 'Credit Card Bills', 'Budget', 'Household Member']) {
      expect(screen.getByRole('button', { name })).toBeTruthy();
    }
    await fireEvent.press(screen.getByRole('button', { name: 'Debts & Loan' }));
    expect(mockPush).toHaveBeenCalledWith('/manage/loans');
  });

  it('shows a titled placeholder with Back', async () => {
    mockParams = { section: 'budgets' };
    await render(<ManageSectionScreen />);
    expect(screen.getByRole('header', { name: 'Budget' })).toBeTruthy();
    expect(screen.getByText('Not built yet')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Back' }));
    expect(mockBack).toHaveBeenCalled();
  });
});

describe('Solms chat', () => {
  it('shows the mock chat, replies to a message and goes Back', async () => {
    await render(<SolmsChatScreen />);
    expect(screen.queryByRole('header', { name: 'Solms' })).toBeNull();
    await fireEvent.changeText(screen.getByLabelText('Message'), 'Hello there');
    await fireEvent.press(screen.getByRole('button', { name: 'Send' }));
    expect(screen.getByText('Hello there')).toBeTruthy();
    expect(screen.getByText('Hello! Good to see you. (Preview: nothing is saved.)')).toBeTruthy();
    expect(screen.getByText('Solms says hello')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Back' }));
    expect(mockBack).toHaveBeenCalled();
  });
});

describe('Solms moods', () => {
  it('acts out what the message asks for', async () => {
    await render(<SolmsChatScreen />);
    for (const [message, caption] of [
      ['I overspent', 'Solms is panicking'],
      ['find my receipt', 'Solms is searching documents'],
      ['remind me tomorrow', 'Solms is taking notes'],
      ['I bought coffee', 'Solms is writing it into the app'],
    ]) {
      await fireEvent.changeText(screen.getByLabelText('Message'), message);
      await fireEvent.press(screen.getByRole('button', { name: 'Send' }));
      expect(screen.getByText(caption)).toBeTruthy();
    }
    await fireEvent.press(screen.getByRole('button', { name: 'Preview Greet' }));
    expect(screen.getByText('Solms says hello')).toBeTruthy();
  });
});

describe('Accounts', () => {
  const account = (over: Record<string, unknown>) => ({
    id: String(Math.random()), target_saving: null, credit_limit: null, bill_day: null, balance: 0, is_active: true, ...over,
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
    expect(screen.getByText('Rp 1.500.000')).toBeTruthy();
    expect(screen.queryByText('Card A')).toBeNull();

    await fireEvent.press(screen.getByRole('tab', { name: 'Credit Card' }));
    expect(screen.getByText('Card A')).toBeTruthy();
    expect(screen.getByText('Card B')).toBeTruthy();
    expect(screen.getByText('Rp 1.000.000')).toBeTruthy();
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
    await fireEvent.changeText(screen.getByLabelText('Account Name'), 'Main Bank');
    await fireEvent.changeText(screen.getByLabelText('Initial Balance (Rp)'), '1.500a000');
    await fireEvent.press(screen.getByRole('button', { name: 'Add Account' }));
    await waitFor(() => expect(api.createAccount).toHaveBeenCalledWith({ name: 'Main Bank', type: 'bank_account', opening_balance: 1500000 }));
    expect(mockBack).toHaveBeenCalled();
  });

  it('Account Type is three choices side by side, and the back arrow returns', async () => {
    await render(<NewAccountScreen />);
    expect(screen.queryByLabelText('Credit limit (Rp)')).toBeNull();
    expect(screen.getByRole('tab', { name: 'Balance' })).toBeTruthy();
    expect(screen.getByRole('tab', { name: 'Saving' })).toBeTruthy();
    await fireEvent.press(screen.getByRole('tab', { name: 'Credit Card' }));
    expect(screen.getByLabelText('Credit limit (Rp)')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Back' }));
    expect(mockBack).toHaveBeenCalled();
    expect(screen.queryByRole('button', { name: 'Cancel' })).toBeNull();
  });

  it('a credit card needs a limit; an empty bill day is sent as 0 (unknown)', async () => {
    mockParams = { type: 'credit_card' };
    api.createAccount.mockResolvedValue('id-2');
    await render(<NewAccountScreen />);
    expect(screen.queryByLabelText('Initial Balance (Rp)')).toBeNull();
    await fireEvent.changeText(screen.getByLabelText('Account Name'), 'Travel Card');
    await fireEvent.press(screen.getByRole('button', { name: 'Add Account' }));
    expect(await screen.findByText('Enter the card limit')).toBeTruthy();
    expect(api.createAccount).not.toHaveBeenCalled();
    await fireEvent.changeText(screen.getByLabelText('Credit limit (Rp)'), '10000000');
    await fireEvent.press(screen.getByRole('button', { name: 'Add Account' }));
    await waitFor(() => expect(api.createAccount).toHaveBeenCalledWith({ name: 'Travel Card', type: 'credit_card', credit_limit: 10000000, bill_day: 0 }));
  });

  it('shows the server answer when the name is already used', async () => {
    api.createAccount.mockRejectedValue(new ApiError(409, 'account_name_taken', 'Account name already used'));
    await render(<NewAccountScreen />);
    await fireEvent.changeText(screen.getByLabelText('Account Name'), 'Main');
    await fireEvent.press(screen.getByRole('button', { name: 'Add Account' }));
    expect(await screen.findByText('Account name already used')).toBeTruthy();
    expect(mockBack).not.toHaveBeenCalled();
  });
});
