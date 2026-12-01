import { confirmProposal, onAccountsChanged } from '@/api';
import { authedPost } from '@/api/session';

jest.mock('@/api/session', () => ({ ...jest.requireActual('@/api/session'), authedPost: jest.fn() }));

it('tells screens to read again after a Confirm, also a failed one', async () => {
  const listener = jest.fn();
  const stop = onAccountsChanged(listener);
  jest.mocked(authedPost).mockResolvedValueOnce({});
  await confirmProposal('p1');
  jest.mocked(authedPost).mockRejectedValueOnce(new Error('lost'));
  await expect(confirmProposal('p1')).rejects.toThrow('lost');
  expect(listener).toHaveBeenCalledTimes(2);
  stop();
});
