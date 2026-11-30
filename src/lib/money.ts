/** Money has at most 2 decimals. This also clears float leftovers such as 0.1 + 0.2. */
export function roundMoney(amount: number): number {
  return Math.round(amount * 100) / 100;
}

const group = (digits: string) => digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.');

/** "1.250.000" or "1.250,50": dots between thousands, a comma before the decimals, shown only when there are any. */
export function formatNumber(amount: number): string {
  const [whole, cents] = Math.abs(roundMoney(amount)).toFixed(2).split('.');
  const sign = roundMoney(amount) < 0 ? '-' : '';
  return `${sign}${group(whole)}${cents === '00' ? '' : `,${cents}`}`;
}

/** "Rp 12.480.000", "-Rp 2.500,50". Six digits or more before the comma are shown rounded, without decimals. */
export function formatRupiah(amount: number): string {
  const text = formatNumber(Math.abs(roundMoney(amount)) >= 100_000 ? Math.round(amount) : amount);
  return text.startsWith('-') ? `-Rp ${text.slice(1)}` : `Rp ${text}`;
}

/** As formatRupiah, but a billion or more is cut to "Rp 1,25 B" so a line with two amounts fits. Cut, never rounded up. */
export function formatRupiahShort(amount: number): string {
  if (Math.abs(amount) < 1e9) return formatRupiah(amount);
  return `${formatRupiah(Math.trunc(amount / 1e7) / 100)} B`;
}
