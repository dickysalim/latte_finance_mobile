import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

const REFRESH_KEY = 'lf_refresh_token';

/**
 * Only the refresh token is stored. The access token lives in memory (15 minutes).
 * Native: Keychain / Keystore through expo-secure-store. Web: localStorage (SecureStore has no web support).
 * TODO before a real web app: localStorage is readable by any script on the page (XSS). The owner accepted it for now; revisit.
 * Every call is wrapped: storage can be blocked (private window), and the app must still work for the session.
 */
const METRIC_KEY = 'lf_home_metric';

/** Which headline Home showed last on this device. */
export async function loadHomeMetric(): Promise<'net_balance' | 'net_worth'> {
  try {
    const found = Platform.OS === 'web' ? globalThis.localStorage?.getItem(METRIC_KEY) : await SecureStore.getItemAsync(METRIC_KEY);
    return found === 'net_worth' ? 'net_worth' : 'net_balance';
  } catch {
    return 'net_balance';
  }
}

export async function saveHomeMetric(metric: 'net_balance' | 'net_worth'): Promise<void> {
  try {
    if (Platform.OS === 'web') globalThis.localStorage?.setItem(METRIC_KEY, metric);
    else await SecureStore.setItemAsync(METRIC_KEY, metric);
  } catch {
    // Not remembered: Home opens on Net Balance next time.
  }
}

export async function loadRefreshToken(): Promise<string | null> {
  try {
    if (Platform.OS === 'web') return globalThis.localStorage?.getItem(REFRESH_KEY) ?? null;
    return await SecureStore.getItemAsync(REFRESH_KEY);
  } catch {
    return null;
  }
}

export async function saveRefreshToken(token: string): Promise<void> {
  try {
    if (Platform.OS === 'web') globalThis.localStorage?.setItem(REFRESH_KEY, token);
    else await SecureStore.setItemAsync(REFRESH_KEY, token);
  } catch {
    // Not persisted: the user stays logged in until the app closes.
  }
}

export async function clearRefreshToken(): Promise<void> {
  try {
    if (Platform.OS === 'web') globalThis.localStorage?.removeItem(REFRESH_KEY);
    else await SecureStore.deleteItemAsync(REFRESH_KEY);
  } catch {
    // Nothing to clear.
  }
}

const MUTE_KEY = 'solms_muted';

/** Whether King Sol was last told to be quiet on this device. */
export async function loadMuted(): Promise<boolean> {
  try {
    return (Platform.OS === 'web' ? globalThis.localStorage?.getItem(MUTE_KEY) : await SecureStore.getItemAsync(MUTE_KEY)) === 'yes';
  } catch {
    return false;
  }
}

export async function saveMuted(muted: boolean): Promise<void> {
  try {
    if (Platform.OS === 'web') globalThis.localStorage?.setItem(MUTE_KEY, muted ? 'yes' : 'no');
    else await SecureStore.setItemAsync(MUTE_KEY, muted ? 'yes' : 'no');
  } catch {
    // Not remembered: he talks again next time.
  }
}
