export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const FIRST_YEAR = 1900;

export type Day = { year: number; month: number; day: number };

const two = (n: number) => String(n).padStart(2, '0');

/** `month` is 0 to 11. */
export const toIso = ({ year, month, day }: Day) => `${year}-${two(month + 1)}-${two(day)}`;

export function fromIso(value: string): Day | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  return m ? { year: Number(m[1]), month: Number(m[2]) - 1, day: Number(m[3]) } : null;
}

/** "28 Feb 1990", or an empty string. Three letters, so a line with a date is not cut off. */
export function longDate(value: string): string {
  const d = fromIso(value);
  return d ? `${d.day} ${MONTHS[d.month]!.slice(0, 3)} ${d.year}` : '';
}

/** `months` on from a date, on `day` of that month, or its last day when the month is shorter. */
export function monthsOn(value: string, months: number, day: number): string {
  const d = fromIso(value);
  if (!d) return '';
  const first = new Date(d.year, d.month + months, 1);
  const year = first.getFullYear();
  const month = first.getMonth();
  return toIso({ year, month, day: Math.min(day, new Date(year, month + 1, 0).getDate()) });
}

/** `days` on from a date. */
export function daysOn(value: string, days: number): string {
  const d = fromIso(value);
  if (!d) return '';
  const next = new Date(d.year, d.month, d.day + days);
  return toIso({ year: next.getFullYear(), month: next.getMonth(), day: next.getDate() });
}

/** The household cycle holding a date, as the first day of the month it starts in. */
export function cycleMonth(value: string, startDay: number): string {
  return monthsOn(value, value >= monthsOn(value, 0, startDay) ? 0 : -1, 1);
}

/** "Nov 2026", from a date or a month written YYYY-MM. */
export function monthName(value: string): string {
  return longDate(`${value.slice(0, 7)}-01`).slice(2);
}

/** A cycle is named after the month it ends in: this many months on from the one it starts in. */
export const cycleShift = (startDay: number) => (startDay > 1 ? 1 : 0);

/** "Dec 2026" for the cycle starting in `month` (its first day, or YYYY-MM). */
export const cycleName = (month: string, startDay: number) => monthName(monthsOn(`${month.slice(0, 7)}-01`, cycleShift(startDay), 1));

/** The weeks of a month, Sunday first; null fills the days of the neighbouring months. */
export function monthGrid(year: number, month: number): (number | null)[][] {
  const lead = new Date(year, month, 1).getDay();
  const length = new Date(year, month + 1, 0).getDate();
  const cells: (number | null)[] = [...Array(lead).fill(null), ...Array.from({ length }, (_, i) => i + 1)];
  while (cells.length % 7) cells.push(null);
  return Array.from({ length: cells.length / 7 }, (_, w) => cells.slice(w * 7, w * 7 + 7));
}

/** The first and last day of the cycle starting in `month` (its first day). */
export const cycleSpan = (month: string, startDay: number) => ({
  from: monthsOn(month, 0, startDay),
  to: daysOn(monthsOn(monthsOn(month, 1, 1), 0, startDay), -1),
});
