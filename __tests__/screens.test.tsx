import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { ApiError } from '@/api';
import HomeScreen from '@/app/(tabs)/index';
import ConfigScreen from '@/app/(tabs)/config';
import HouseholdScreen from '@/app/(tabs)/household';
import LoginScreen from '@/app/login';
import SignupScreen from '@/app/signup';

const mockReload = jest.fn();
const mockSignOut = jest.fn();
let mockMe: unknown = null;

jest.mock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default);
jest.mock('@/auth/provider', () => ({
  useAuth: () => ({ me: mockMe, reload: mockReload, signOut: mockSignOut, status: 'ready' }),
}));
jest.mock('expo-secure-store', () => ({}));
jest.mock('@/api', () => {
  const actual = jest.requireActual('@/api');
  return { ...actual, login: jest.fn(), googleLogin: jest.fn(), resendVerification: jest.fn(), signUp: jest.fn() };
});

const api = jest.requireMock('@/api') as { login: jest.Mock; resendVerification: jest.Mock; signUp: jest.Mock };

beforeEach(() => {
  jest.clearAllMocks();
  mockMe = null;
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

describe('Household', () => {
  it('says whose household it is and whether it is her own', async () => {
    mockMe = { household_id: 'h1', home_household_id: 'h1', household_owner_name: 'alice smith' };
    await render(<HouseholdScreen />);
    expect(screen.getByText("Alice Smith's household")).toBeTruthy();
    expect(screen.getByText('Your own household')).toBeTruthy();
  });
  it('says so when she joined someone else', async () => {
    mockMe = { household_id: 'h2', home_household_id: 'h1', household_owner_name: 'bob lee' };
    await render(<HouseholdScreen />);
    expect(screen.getByText('A household you joined')).toBeTruthy();
  });
});
