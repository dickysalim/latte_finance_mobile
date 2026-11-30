import { cycleFigures } from '@/lib/netHistory';

// Cycles start on day 23; the current one is 23 Nov to 22 Dec.
const changes = [
  { date: '2026-10-23', saving: false, change: 100 },
  { date: '2026-11-22', saving: false, change: -30 },
  { date: '2026-11-23', saving: false, change: 500.1 },
  { date: '2026-11-25', saving: true, change: -200 },
  { date: '2026-11-25', saving: false, change: 0.2 },
];

describe('cycleFigures', () => {
  it('gives the current cycle the amount now and its own changes', () => {
    expect(cycleFigures(1000, changes, 'net_balance', '2026-11-01', 23, '2026-11-01')).toEqual({ amount: 1000, change: 500.3 });
    expect(cycleFigures(1000, changes, 'net_worth', '2026-11-01', 23, '2026-11-01')).toEqual({ amount: 1000, change: 300.3 });
  });

  it('takes later changes off for a past cycle', () => {
    expect(cycleFigures(1000, changes, 'net_balance', '2026-10-01', 23, '2026-11-01')).toEqual({ amount: 499.7, change: 70 });
  });
});
