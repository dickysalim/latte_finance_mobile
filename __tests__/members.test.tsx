import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import InvitesScreen from '@/app/manage/invites';
import MemberInviteScreen from '@/app/manage/member-invite';
import MembersScreen from '@/app/manage/members';

const mockBack = jest.fn();
const mockDismissTo = jest.fn();
const mockReload = jest.fn();
let mockMe: Record<string, unknown> = {};
jest.mock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default);
jest.mock('expo-router', () => ({
  ...jest.requireActual('expo-router'),
  useRouter: () => ({ push: jest.fn(), back: mockBack, replace: jest.fn(), dismissTo: mockDismissTo, canGoBack: () => true }),
  usePathname: () => '/',
}));
jest.mock('expo-secure-store', () => ({}));
jest.mock('@/auth/provider', () => ({ useAuth: () => ({ me: mockMe, reload: mockReload }) }));
jest.mock('@/api', () => ({
  ...jest.requireActual('@/api'),
  listMembers: jest.fn(),
  listSentInvites: jest.fn(),
  listInvites: jest.fn(),
  createInvite: jest.fn(),
  removeMember: jest.fn(),
  resendInvite: jest.fn(),
  leaveHousehold: jest.fn(),
  acceptInvite: jest.fn(),
}));
const api = jest.requireMock('@/api') as Record<string, jest.Mock>;

const alice = { user_id: 'u1', name: 'alice', username: 'alice', is_owner: true, is_home: true, joined_at: 1 };
const bob = { user_id: 'u2', name: 'bob', username: 'bob', is_owner: false, is_home: false, joined_at: 2 };

beforeEach(() => {
  jest.clearAllMocks();
  mockMe = { id: 'u1', is_owner: true, can_leave: false, household_owner_name: 'alice' };
  api.listMembers.mockResolvedValue([alice, bob]);
  api.listSentInvites.mockResolvedValue([
    { invite_id: 'i1', email: 'carol@example.com', status: 'open', expired: false, invited_by_name: 'alice', created_at: 1 },
  ]);
});

describe('Household Member', () => {
  it('lets the owner remove a member after asking', async () => {
    api.removeMember.mockResolvedValue({});
    await render(<MembersScreen />);
    expect(await screen.findByText('Alice (you)')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Invite' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Leave Household' })).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Manage Bob' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Remove from Household' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Remove' }));
    await waitFor(() => expect(api.removeMember).toHaveBeenCalledWith('u2'));
  });

  it('resends an invite after asking', async () => {
    api.resendInvite.mockResolvedValue({ id: 'i2', email_sent: true });
    await render(<MembersScreen />);
    await fireEvent.press(await screen.findByText('Invites'));
    await fireEvent.press(screen.getByRole('button', { name: 'Resend invite to carol@example.com' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Resend' }));
    expect(await screen.findByText('Sent again just now')).toBeTruthy();
    expect(api.resendInvite).toHaveBeenCalledWith('i1');
  });

  it('gives a member no owner actions, and a way to leave', async () => {
    mockMe = { id: 'u2', is_owner: false, can_leave: true, household_owner_name: 'alice' };
    api.leaveHousehold.mockResolvedValue(undefined);
    await render(<MembersScreen />);
    expect(await screen.findByText('Bob (you)')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Invite' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Manage Alice' })).toBeNull();
    await fireEvent.press(screen.getByText('Invites'));
    expect(screen.getByText('carol@example.com')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Withdraw invite to carol@example.com' })).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Leave Household' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Leave' }));
    await waitFor(() => expect(mockDismissTo).toHaveBeenCalledWith('/'));
    expect(mockReload).toHaveBeenCalled();
  });

  it('sends an invite, and stays when the email does not leave', async () => {
    api.createInvite.mockResolvedValueOnce({ id: 'i2', email_sent: false }).mockResolvedValueOnce({ id: 'i3', email_sent: true });
    await render(<MemberInviteScreen />);
    await fireEvent.press(screen.getByRole('button', { name: 'Send Invite' }));
    expect(api.createInvite).not.toHaveBeenCalled();
    await fireEvent.changeText(screen.getByLabelText('Email'), ' Dan@Example.com ');
    await fireEvent.press(screen.getByRole('button', { name: 'Send Invite' }));
    expect(await screen.findByText(/the email did not send/)).toBeTruthy();
    expect(api.createInvite).toHaveBeenCalledWith('dan@example.com');
    expect(mockBack).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByRole('button', { name: 'Send Invite' }));
    await waitFor(() => expect(mockBack).toHaveBeenCalled());
  });

  it('accepts a received invite and goes home', async () => {
    api.listInvites.mockResolvedValue([{ invite_id: 'i9', household_id: 'h', invited_by_name: 'bob', created_at: 1 }]);
    api.acceptInvite.mockResolvedValue(undefined);
    await render(<InvitesScreen />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Accept' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Join' }));
    await waitFor(() => expect(mockDismissTo).toHaveBeenCalledWith('/'));
    expect(api.acceptInvite).toHaveBeenCalledWith('i9');
  });
});
