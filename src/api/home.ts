import { expect, type Tag } from './cache';
import { authedPost } from './session';

/** /home: what Home shows, each part as its own route answers it. A part the worker could not read is left out. */
type HomeReply = {
  setting?: unknown;
  today?: string;
  span?: { from: string; to: string };
  accounts?: unknown[];
  changes?: unknown[];
  bills?: unknown[];
  recurring?: unknown[];
  loans?: unknown[];
  budgets?: unknown[];
  transactions?: unknown[];
};

const PLAN: Tag[] = ['planning', 'accounts', 'categories'];

/**
 * Reads everything Home needs in one request, as the app opens, so Home is drawn whole from the start. The parts fill
 * the shared reads (api/cache) that Home's own pieces ask for: they wait for this answer instead of asking one by one.
 * Anything missing from it (an older worker without /home, a part that failed) is read on its own as before.
 */
export function readHome(): void {
  const reply = authedPost<HomeReply>('/home').catch(() => ({}) as HomeReply);
  const part = <K extends keyof HomeReply>(key: K) => reply.then((r) => r[key]);
  expect('setting', ['setting'], part('setting'));
  expect('accounts', ['accounts'], part('accounts'));
  // The same `from` as Home's own read (app/(tabs)/index.tsx).
  expect('changes:2000-01-01', ['accounts'], part('changes'));
  expect('cc-bills', PLAN, part('bills'));
  expect('recurring:', PLAN, part('recurring'));
  expect('loans:', PLAN, part('loans'));
  expect('budgets:', PLAN, part('budgets'));
  // The cycle is only known from the answer; Home asks for it after reading the setting, from the same answer.
  void reply.then((r) => {
    if (r.span && r.transactions) expect(`tx:${r.span.from}:${r.span.to}`, ['accounts', 'categories'], Promise.resolve(r.transactions));
  });
}
