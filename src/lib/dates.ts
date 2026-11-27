import { getSetting } from '@/api';

/** Today (YYYY-MM-DD) in the household's time zone, never UTC. */
export async function householdToday(): Promise<string> {
  const { timezone } = await getSetting();
  return new Intl.DateTimeFormat('en-CA', { timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
}

export const digits = (text: string) => text.replace(/\D/g, '');
