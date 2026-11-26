/** One or more well known places for each offset. The last number is the standard offset in minutes, used when the device cannot work it out. */
const ZONES: [zone: string, city: string, minutes: number][] = [
  ['Pacific/Pago_Pago', 'Pago Pago', -660],
  ['Pacific/Honolulu', 'Honolulu', -600],
  ['America/Anchorage', 'Anchorage', -540],
  ['America/Los_Angeles', 'Los Angeles', -480],
  ['America/Denver', 'Denver', -420],
  ['America/Chicago', 'Chicago', -360],
  ['America/New_York', 'New York', -300],
  ['America/Halifax', 'Halifax', -240],
  ['America/Sao_Paulo', 'Sao Paulo', -180],
  ['Atlantic/South_Georgia', 'South Georgia', -120],
  ['Atlantic/Azores', 'Azores', -60],
  ['Europe/London', 'London', 0],
  ['Europe/Paris', 'Paris', 60],
  ['Africa/Cairo', 'Cairo', 120],
  ['Europe/Istanbul', 'Istanbul', 180],
  ['Asia/Tehran', 'Tehran', 210],
  ['Asia/Dubai', 'Dubai', 240],
  ['Asia/Kabul', 'Kabul', 270],
  ['Asia/Karachi', 'Karachi', 300],
  ['Asia/Kolkata', 'India', 330],
  ['Asia/Kathmandu', 'Kathmandu', 345],
  ['Asia/Dhaka', 'Dhaka', 360],
  ['Asia/Yangon', 'Yangon', 390],
  ['Asia/Jakarta', 'Jakarta (WIB)', 420],
  ['Asia/Bangkok', 'Bangkok', 420],
  ['Asia/Makassar', 'Bali, Makassar (WITA)', 480],
  ['Asia/Singapore', 'Singapore', 480],
  ['Asia/Jayapura', 'Jayapura (WIT)', 540],
  ['Asia/Tokyo', 'Tokyo', 540],
  ['Australia/Adelaide', 'Adelaide', 570],
  ['Australia/Sydney', 'Sydney', 600],
  ['Pacific/Noumea', 'Noumea', 660],
  ['Pacific/Auckland', 'Auckland', 720],
  ['Pacific/Tongatapu', 'Tonga', 780],
];

/** Minutes ahead of GMT right now (daylight saving included), or null when the device does not know the zone. */
function offsetNow(zone: string, now: Date): number | null {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: zone,
      hourCycle: 'h23',
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
      hour: 'numeric',
      minute: 'numeric',
    }).formatToParts(now);
    const get = (type: string) => Number(parts.find((p) => p.type === type)?.value);
    const wall = Date.UTC(get('year'), get('month') - 1, get('day'), get('hour'), get('minute'));
    // The wall time has no seconds, so the moment it is compared with must not either.
    const minutes = Math.round((wall - Math.floor(now.getTime() / 60000) * 60000) / 60000);
    return Number.isFinite(minutes) ? minutes : null;
  } catch {
    return null;
  }
}

function gmt(minutes: number): string {
  const abs = Math.abs(minutes);
  const rest = abs % 60;
  return `GMT${minutes < 0 ? '-' : '+'}${Math.floor(abs / 60)}${rest ? `:${String(rest).padStart(2, '0')}` : ''}`;
}

export type TimezoneOption = { value: string; label: string };

/** The choices, west to east. A saved zone that is not listed is added, so it is never lost. */
export function timezoneOptions(current: string, now = new Date()): TimezoneOption[] {
  const rows = ZONES.map(([zone, city, standard]) => ({ zone, city, minutes: offsetNow(zone, now) ?? standard }));
  if (current && !ZONES.some(([zone]) => zone === current)) {
    rows.push({ zone: current, city: current, minutes: offsetNow(current, now) ?? 0 });
  }
  return rows.sort((a, b) => a.minutes - b.minutes).map((r) => ({ value: r.zone, label: `${gmt(r.minutes)} · ${r.city}` }));
}
