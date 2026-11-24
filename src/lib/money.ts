/** Money is a whole number of rupiah. "Rp 12.480.000": dots between thousands, no decimals. */
export function formatRupiah(amount: number): string {
  const sign = amount < 0 ? '-' : '';
  return `${sign}Rp ${Math.abs(Math.trunc(amount)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.')}`;
}
