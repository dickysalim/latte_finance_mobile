import { formatRupiah } from '@/lib/money';

describe('formatRupiah', () => {
  it('uses dots between thousands and no decimals', () => {
    expect(formatRupiah(0)).toBe('Rp 0');
    expect(formatRupiah(999)).toBe('Rp 999');
    expect(formatRupiah(12480000)).toBe('Rp 12.480.000');
    expect(formatRupiah(-2500)).toBe('-Rp 2.500');
  });
});
