import type { CardBill, Recurring } from '@/api';
import { openBills, openRecurring } from '@/lib/settlement';

// Cycle starting on day 23: 23 Nov to 22 Dec.
const TODAY = '2026-11-30';

const recurring = (over: Partial<Recurring>) => ({ id: 'r', name: 'Rent', state: 'active', paid: false, due_date: '2026-12-01', ...over }) as Recurring;
const bill = (over: Partial<CardBill>) =>
  ({ id: 'b', account_name: 'Card', date: '2026-11-10', minimum_payment: 50, paid: 0, settled: false, ...over }) as CardBill;

describe('Home dues', () => {
  it('keeps open recurrings of this cycle, oldest due first', () => {
    const items = [
      recurring({}),
      recurring({ id: 'late', due_date: '2026-11-25' }),
      recurring({ id: 'next', due_date: '2026-12-23' }),
      recurring({ id: 'paid', paid: true }),
      recurring({ id: 'ended', state: 'ended' }),
    ];
    expect(openRecurring(items, TODAY, 23).map((r) => r.id)).toEqual(['late', 'r']);
  });

  it('keeps unsettled bills below their minimum, oldest due first', () => {
    const items = [bill({ date: '2026-11-20' }), bill({ id: 'old' }), bill({ id: 'min', paid: 50 }), bill({ id: 'settled', settled: true })];
    expect(openBills(items, TODAY, 23).map((b) => b.id)).toEqual(['old', 'b']);
  });
});
