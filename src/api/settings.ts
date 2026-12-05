import type { Gender } from './auth';
import { invalidate, shared } from './cache';
import { authedPost } from './session';

export type SavingsMetric = 'net_balance' | 'net_worth';

export type HouseholdSetting = {
  cycle_start_day: number;
  savings_target_amount: number;
  savings_target_metrics: SavingsMetric;
  /** A time zone name such as Asia/Jakarta. */
  timezone: string;
};

export const getSetting = () => shared('setting', ['setting'], () => authedPost<HouseholdSetting>('/setting-get'));

export async function updateSetting(input: Partial<HouseholdSetting>): Promise<Record<string, never>> {
  const reply = await authedPost<Record<string, never>>('/setting-update', input);
  invalidate('setting');
  return reply;
}

export type ProfileInput = {
  name?: string;
  username?: string;
  gender?: Gender;
  /** YYYY-MM-DD; an empty string clears it. */
  date_of_birth?: string;
  date_of_birth_declined?: boolean;
};

export const updateProfile = (input: ProfileInput) => authedPost<Record<string, never>>('/profile-update', input);

/** Owner only. An empty name goes back to the default. */
export const updateHousehold = (name: string) => authedPost<Record<string, never>>('/household-update', { name });

export const changePassword = (input: { current_password: string; new_password: string }) =>
  authedPost<Record<string, never>>('/change-password', input);

/** Closes the account for good. Google-only users have no password to send. */
export const deactivateAccount = (current_password?: string) =>
  authedPost<Record<string, never>>('/deactivate-account', current_password ? { current_password } : {});
