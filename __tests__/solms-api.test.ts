import { askSolms, onAccountsChanged } from '@/api';
import { authedPost } from '@/api/session';

jest.mock('@/api/session', () => ({ ...jest.requireActual('@/api/session'), authedPost: jest.fn() }));

it('tells screens to read again after Solms answers or fails', async () => {
  const listener = jest.fn();
  const stop = onAccountsChanged(listener);
  jest.mocked(authedPost).mockResolvedValueOnce({ reply: 'ok' });
  await expect(askSolms('hi')).resolves.toBe('ok');
  jest.mocked(authedPost).mockRejectedValueOnce(new Error('lost'));
  await expect(askSolms('hi')).rejects.toThrow('lost');
  expect(listener).toHaveBeenCalledTimes(2);
  stop();
});
