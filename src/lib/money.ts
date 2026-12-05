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

/** "1,74M", "260K": cut, never rounded up, to at most 2 decimals. Under a thousand it is written in full. */
export function shortNumber(amount: number): string {
  const size = Math.abs(amount);
  const cut = (unit: number) => String(Math.floor((size / unit) * 100 + 1e-6) / 100).replace('.', ',');
  const text = size >= 1e12 ? `${cut(1e12)}T` : size >= 1e9 ? `${cut(1e9)}B` : size >= 1e6 ? `${cut(1e6)}M` : size >= 1e3 ? `${Math.floor(size / 1e3)}K` : String(Math.trunc(size));
  return amount < 0 && text !== '0' ? `-${text}` : text;
}

/** From this much, a headline figure is cut to "Rp 110,45M". */
export const LONG_FIGURE = 1e8;

/** Every digit below `LONG_FIGURE`, cut to 2 decimals with M, B or T from there. */
export const compactRupiah = (amount: number) => (Math.abs(amount) < LONG_FIGURE ? formatRupiah(amount) : `${amount < 0 ? '-' : ''}Rp ${shortNumber(Math.abs(amount))}`);

/** As `compactRupiah`, but cut already from a million: for a line holding two amounts. */
export const cutRupiah = (amount: number) => (Math.abs(amount) < 1e6 ? formatRupiah(amount) : `${amount < 0 ? '-' : ''}Rp ${shortNumber(Math.abs(amount))}`);

/** "Rp 99.999": cents are cut, not rounded. */
export const wholeRupiah = (amount: number) => formatRupiah(Math.trunc(amount));

/** As formatRupiah, but a billion or more is cut to "Rp 1,25 B" so a line with two amounts fits. Cut, never rounded up. */
export function formatRupiahShort(amount: number): string {
  if (Math.abs(amount) < 1e9) return formatRupiah(amount);
  return `${formatRupiah(Math.trunc(amount / 1e7) / 100)} B`;
}
