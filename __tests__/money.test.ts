import { evaluate, press, showFormula, type Key } from '@/lib/calculator';
import { formatNumber, formatRupiah, roundMoney } from '@/lib/money';

describe('formatRupiah', () => {
  it('uses dots between thousands and a comma only before real decimals', () => {
    expect(formatRupiah(0)).toBe('Rp 0');
    expect(formatRupiah(999)).toBe('Rp 999');
    expect(formatRupiah(12480000)).toBe('Rp 12.480.000');
    expect(formatRupiah(-2500)).toBe('-Rp 2.500');
    expect(formatRupiah(1250.5)).toBe('Rp 1.250,50');
    expect(formatNumber(0.1 + 0.2)).toBe('0,30');
    expect(formatRupiah(-0.001)).toBe('Rp 0');
    expect(formatRupiah(99999.5)).toBe('Rp 99.999,50');
    expect(formatRupiah(2345678.32)).toBe('Rp 2.345.678');
    expect(formatRupiah(-100000.75)).toBe('-Rp 100.001');
  });
});

describe('calculator', () => {
  const type = (...keys: Key[]) => keys.reduce(press, '');

  it('keeps 2 decimals at most', () => {
    expect(type('1', ',', '2', '3', '4', ',')).toBe('1.23');
    expect(type(',', '5')).toBe('0.5');
    expect(evaluate('10/3')).toBe(3.33);
    expect(roundMoney(evaluate('0.1+0.2')!)).toBe(0.3);
  });

  it('multiplies and divides before it adds and subtracts', () => {
    expect(evaluate('100+50*2-30/3')).toBe(190);
    expect(evaluate('100+')).toBe(100);
    expect(evaluate('1/0')).toBeNull();
    expect(evaluate('')).toBeNull();
  });

  it('swaps a second operator, ignores a leading one and has no leading zeros', () => {
    expect(type('+', '0', '7', '+', '*', '2')).toBe('7*2');
    expect(type('7', '*', '2', '=')).toBe('14');
    expect(type('000')).toBe('0');
    expect(type('9', 'back', 'clear')).toBe('');
  });

  it('reads in dot notation', () => {
    expect(showFormula('1000000+2500.5*3')).toBe('1.000.000 + 2.500,5 × 3');
  });
});
