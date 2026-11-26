import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { ApiError } from '@/api';
import HomeScreen from '@/app/(tabs)/index';
import ConfigScreen from '@/app/(tabs)/config';
import AccountsScreen from '@/app/(tabs)/accounts';
import NewAccountScreen from '@/app/account-new';
import EditAccountScreen from '@/app/account-edit';
import AdjustBalanceScreen from '@/app/account-adjust';
import HouseholdScreen from '@/app/(tabs)/household';
import SolmsChatScreen from '@/app/solms-chat';
import ManageSectionScreen from '@/app/manage/[section]';
import PasswordScreen from '@/app/manage/password';
import DeleteAccountScreen from '@/app/manage/delete-account';
import ProfileScreen from '@/app/manage/profile';
import SettingsScreen from '@/app/manage/settings';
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
const mockReplace = jest.fn();
let mockHistory = true;
let mockPath = '/';
let mockParams: Record<string, string> = {};
jest.mock('expo-router', () => ({
  ...jest.requireActual('expo-router'),
  useRouter: () => ({ push: mockPush, back: mockBack, replace: mockReplace, canGoBack: () => mockHistory }),
  usePathname: () => mockPath,
  useLocalSearchParams: () => mockParams,
  useFocusEffect: () => {},
}));
jest.mock('expo-secure-store', () => ({}));
let mockKeyboard = false;
jest.mock('@/lib/useKeyboardOpen', () => ({ useKeyboardOpen: () => mockKeyboard }));
jest.mock('@/api', () => {
  const actual = jest.requireActual('@/api');
  return { ...actual, login: jest.fn(), googleLogin: jest.fn(), resendVerification: jest.fn(), signUp: jest.fn(), listAccounts: jest.fn(), createAccount: jest.fn(), updateAccount: jest.fn(), adjustBalance: jest.fn(), deleteAccount: jest.fn(), listCategories: jest.fn(), getSetting: jest.fn(), updateSetting: jest.fn(), updateProfile: jest.fn(), updateHousehold: jest.fn(), changePassword: jest.fn(), deactivateAccount: jest.fn() };
});

const api = jest.requireMock('@/api') as { login: jest.Mock; resendVerification: jest.Mock; signUp: jest.Mock; listAccounts: jest.Mock; createAccount: jest.Mock; updateAccount: jest.Mock; adjustBalance: jest.Mock; deleteAccount: jest.Mock; listCategories: jest.Mock; getSetting: jest.Mock; updateSetting: jest.Mock; updateProfile: jest.Mock; updateHousehold: jest.Mock; changePassword: jest.Mock; deactivateAccount: jest.Mock };

beforeEach(() => {
  jest.clearAllMocks();
  mockMe = null;
  mockParams = {};
  mockKeyboard = false;
});

describe('Keyboard', () => {
  it('hides the footer button while the keyboard is up, and keeps the form', async () => {
    mockKeyboard = true;
    await render(<NewAccountScreen />);
    expect(screen.getByLabelText('Account Name')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Add Account' })).toBeNull();
  });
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
  it('shows name and username only, and logs out', async () => {
    mockMe = { name: 'anne-marie de vries', username: 'anne.marie', email: 'anne@example.com', household_owner_name: 'alice smith' };
    await render(<ConfigScreen />);
    expect(screen.getByText('Anne-Marie De Vries')).toBeTruthy();
    expect(screen.getByText('@anne.marie')).toBeTruthy();
    expect(screen.queryByText('anne@example.com')).toBeNull();
    expect(screen.queryByText("Alice Smith's household")).toBeNull();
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
    for (const name of ['Recurring', 'Debts & Loan', 'Credit Card Bills', 'Budget', 'Category', 'Household Member']) {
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
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Prefer not to say my date of birth' }));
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

  it('titles the Household tab with the name', async () => {
    mockMe = { household_name: 'The Latte House', household_owner_name: 'alice' };
    await render(<HouseholdScreen />);
    expect(screen.getByRole('header', { name: 'The Latte House' })).toBeTruthy();
  });

  it('shows the saved settings and saves the changes', async () => {
    api.getSetting.mockResolvedValue({ cycle_start_day: 1, savings_target_amount: 0, savings_target_metrics: 'net_balance', timezone: 'Asia/Jakarta' });
    api.updateSetting.mockResolvedValue({});
    await render(<SettingsScreen />);
    await fireEvent.changeText(await screen.findByLabelText('Cycle start day'), '40');
    await fireEvent.press(screen.getByRole('button', { name: 'Save' }));
    expect(screen.getByText('Cycle start day must be 1 to 31')).toBeTruthy();
    await fireEvent.changeText(screen.getByLabelText('Cycle start day'), '25');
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
    await fireEvent.press(screen.getByRole('button', { name: 'Delete my account' }));
    expect(api.deactivateAccount).not.toHaveBeenCalled();
    await fireEvent.changeText(screen.getByLabelText('Current password'), 'Sturdy-Pass-123');
    await fireEvent.press(screen.getByRole('button', { name: 'Delete my account' }));
    await waitFor(() => expect(mockSignOut).toHaveBeenCalled());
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
    await fireEvent.changeText(screen.getByLabelText('Account Name'), 'Main Bank');
    await typeMoney('Initial Balance (Rp)', '1500000');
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
    await typeMoney('Credit limit (Rp)', '10000000');
    await fireEvent.press(screen.getByRole('button', { name: 'Add Account' }));
    await waitFor(() => expect(api.createAccount).toHaveBeenCalledWith({ name: 'Travel Card', type: 'credit_card', credit_limit: 10000000, bill_day: 0 }));
  });

  it('a new card can start with an amount already spent, not carried over from a typed balance', async () => {
    api.createAccount.mockResolvedValue('id-3');
    await render(<NewAccountScreen />);
    await typeMoney('Initial Balance (Rp)', '5000');
    await fireEvent.press(screen.getByRole('tab', { name: 'Credit Card' }));
    await fireEvent.changeText(screen.getByLabelText('Account Name'), 'Travel Card');
    await typeMoney('Credit limit (Rp)', '10000000');
    await typeMoney('Initial Amount Spent (Rp)', '250000');
    await fireEvent.press(screen.getByRole('button', { name: 'Add Account' }));
    await waitFor(() => expect(api.createAccount).toHaveBeenCalledWith({ name: 'Travel Card', type: 'credit_card', credit_limit: 10000000, bill_day: 0, opening_balance: 250000 }));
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

describe('Money calculator', () => {
  it('shows the formula above the keys and the result in the field, with dot notation', async () => {
    api.createAccount.mockResolvedValue('id-3');
    await render(<NewAccountScreen />);
    await fireEvent.press(screen.getByRole('button', { name: 'Initial Balance (Rp)' }));
    for (const name of ['1', '000', '000', 'Plus', '2', '5', '0', 'Decimal comma', '5']) await fireEvent.press(screen.getByRole('button', { name }));
    expect(screen.getByTestId('calculator-formula')).toHaveTextContent('1.000.000 + 250,5');
    expect(screen.getByText('1.000.250,50', { includeHiddenElements: true })).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Done' }));
    expect(screen.queryByRole('button', { name: 'Plus' })).toBeNull();
    await fireEvent.changeText(screen.getByLabelText('Account Name'), 'Main');
    await fireEvent.press(screen.getByRole('button', { name: 'Add Account' }));
    await waitFor(() => expect(api.createAccount).toHaveBeenCalledWith({ name: 'Main', type: 'bank_account', opening_balance: 1000250.5 }));
  });

  it('cannot finish on a negative amount', async () => {
    await render(<NewAccountScreen />);
    await fireEvent.press(screen.getByRole('button', { name: 'Initial Balance (Rp)' }));
    for (const name of ['5', 'Minus', '9']) await fireEvent.press(screen.getByRole('button', { name }));
    expect(screen.getByText('The amount cannot be negative')).toBeTruthy();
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

  it('saves only what changed, and shows the balance without a field to type in', async () => {
    mockParams = { id: 'c1' };
    api.listAccounts.mockResolvedValue([card]);
    await render(<EditAccountScreen />);
    await fireEvent.changeText(await screen.findByLabelText('Account Name'), 'Visa');
    await fireEvent.press(screen.getByRole('button', { name: 'Change icon' }));
    await fireEvent.press(screen.getByRole('radio', { name: 'Wallet icon' }));
    expect(screen.queryByRole('radio', { name: 'Wallet icon' })).toBeNull();
    expect(screen.getByText('Rp 1.000.000')).toBeTruthy();
    expect(screen.queryByLabelText('Amount owed (Rp)')).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(mockBack).toHaveBeenCalled());
    expect(api.updateAccount).toHaveBeenCalledWith('c1', { name: 'Visa', icon: 'wallet' });
    expect(api.adjustBalance).not.toHaveBeenCalled();
  });

  it('changes nothing when nothing was edited', async () => {
    mockParams = { id: 'c1' };
    api.listAccounts.mockResolvedValue([card]);
    await render(<EditAccountScreen />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Save' }));
    await waitFor(() => expect(mockBack).toHaveBeenCalled());
    expect(api.updateAccount).not.toHaveBeenCalled();
    expect(api.adjustBalance).not.toHaveBeenCalled();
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
    await typeMoney('New amount spent (Rp)', keys);
  }

  it('a card cannot type an amount before choosing how to enter it, and limit left works backwards from the limit', async () => {
    await render(<AdjustBalanceScreen />);
    expect(await screen.findByRole('button', { name: 'New amount (Rp)' })).toBeDisabled();
    await fireEvent.press(screen.getByRole('tab', { name: 'Limit Left' }));
    await typeMoney('New limit left (Rp)', '6000000');
    await fireEvent.press(screen.getByRole('button', { name: 'Save Adjustment' }));
    expect(await screen.findByText('Cannot be more than the card limit')).toBeTruthy();
    await typeMoney('New limit left (Rp)', '3000000');
    expect(screen.getByText('▲ +Rp 1.000.000')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Save Adjustment' }));
    await waitFor(() => expect(mockBack).toHaveBeenCalled());
    expect(api.adjustBalance).toHaveBeenCalledWith('c1', -1_000_000, 'Asia/Jakarta', { category_id: undefined, exclude_from_pnl: false });
  });

  it('opens from Edit Account', async () => {
    await render(<EditAccountScreen />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Adjust Balance' }));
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
    await fireEvent.changeText(screen.getByLabelText('Name (optional)'), ' Late fee ');
    await fireEvent.changeText(screen.getByLabelText('Description (optional)'), 'Charged by the bank');
    await fireEvent.press(screen.getByRole('button', { name: 'Save Adjustment' }));
    await waitFor(() => expect(mockBack).toHaveBeenCalled());
    expect(api.adjustBalance).toHaveBeenCalledWith('c1', -200_000, 'Asia/Jakarta', { name: 'Late fee', description: 'Charged by the bank', category_id: undefined, exclude_from_pnl: false });
  });

  it('offers expense categories when a card owes more, and can hide the adjustment', async () => {
    await render(<AdjustBalanceScreen />);
    expect(await screen.findByText('Card A')).toBeTruthy();
    expect(screen.getByText('Current Amount Spent')).toBeTruthy();
    await typeSpent( '1200000');
    expect(screen.getByText('▲ +Rp 200.000')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Category' }));
    expect(screen.queryByRole('button', { name: 'salary' })).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'coffee' }));
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Hide from calculations' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Save Adjustment' }));
    await waitFor(() => expect(mockBack).toHaveBeenCalled());
    expect(api.adjustBalance).toHaveBeenCalledWith('c1', -200_000, 'Asia/Jakarta', { category_id: 'k1', exclude_from_pnl: true });
  });

  it('drops a category that no longer fits the direction', async () => {
    await render(<AdjustBalanceScreen />);
    await typeSpent( '1200000');
    await fireEvent.press(screen.getByRole('button', { name: 'Category' }));
    await fireEvent.press(screen.getByRole('button', { name: 'coffee' }));
    await typeSpent( '500000');
    await fireEvent.press(screen.getByRole('button', { name: 'Save Adjustment' }));
    await waitFor(() => expect(mockBack).toHaveBeenCalled());
    expect(api.adjustBalance).toHaveBeenCalledWith('c1', 500_000, 'Asia/Jakarta', { category_id: undefined, exclude_from_pnl: false });
  });
});
