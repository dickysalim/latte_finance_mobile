/**
 * The same field rules the worker runs (api_contracts, convention: validation), so a form can answer
 * before the request. The worker still has the last word: its 422 messages are shown as they come.
 * Keep this file in step with latte_finance_worker/src/lib/validate.ts.
 * Callers clean the value first (`clean`, and `cleanName` for the name), as the worker does.
 */
const MSG = {
  email: 'Enter a valid email',
  username: '3 to 20 characters: a to z, 0 to 9, . and _ only, starting and ending with a letter or number',
  name: '2 to 50 letters, with single spaces between words',
  password: '8 to 64 characters with a lowercase letter, an uppercase letter and a number',
  passwordCommon: 'Too common, please pick another password',
  passwordHasUsername: 'Password must not contain your username',
  repeat: 'Passwords do not match',
};

export const limits = { email: 254, username: 20, name: 50, password: 64 } as const;

const EMAIL_LOCAL = /^[a-z0-9_%+-]+(\.[a-z0-9_%+-]+)*$/;
const EMAIL_LABEL = /^[a-z0-9]([a-z0-9-]*[a-z0-9])?$/;

/** The most used passwords, compared in lowercase. */
const COMMON = new Set([
  'password', 'password1', 'password12', 'password123', 'password1234', 'passw0rd', 'p@ssw0rd', 'p@ssword1',
  '12345678', '123456789', '1234567890', '123123123', '11111111', '00000000', '87654321',
  'qwerty123', 'qwertyuiop', 'qwerty12345', '1q2w3e4r', '1q2w3e4r5t', 'q1w2e3r4', 'zaq12wsx',
  'iloveyou', 'iloveyou1', 'welcome1', 'welcome123', 'letmein123', 'admin123', 'administrator',
  'abc12345', 'abcd1234', 'abcdefgh1', 'monkey123', 'dragon123', 'football1', 'baseball1',
  'sunshine1', 'princess1', 'superman1', 'trustno1', 'changeme', 'changeme123', 'latte123', 'lattefinance',
]);

export const validation = {
  email(value: string): string | undefined {
    const at = value.indexOf('@');
    if (value.length > limits.email || at < 1 || at !== value.lastIndexOf('@')) return MSG.email;
    const local = value.slice(0, at);
    const labels = value.slice(at + 1).split('.');
    if (local.length > 64 || !EMAIL_LOCAL.test(local)) return MSG.email;
    if (labels.length < 2 || !labels.every((l) => l.length <= 63 && EMAIL_LABEL.test(l))) return MSG.email;
    return /^[a-z]{2,24}$/.test(labels[labels.length - 1]!) ? undefined : MSG.email;
  },
  username(value: string): string | undefined {
    const ok = value.length >= 3 && value.length <= limits.username && /^[a-z0-9]+([._][a-z0-9]+)*$/.test(value);
    return ok ? undefined : MSG.username;
  },
  name(value: string): string | undefined {
    const ok = value.length >= 2 && value.length <= limits.name && /^\p{L}+( \p{L}+)*$/u.test(value);
    return ok ? undefined : MSG.name;
  },
  /** `username` is the cleaned username typed next to the password, when the form has one. */
  password(value: string, username = ''): string | undefined {
    if (value.length < 8 || value.length > limits.password) return MSG.password;
    if (!/[a-z]/.test(value) || !/[A-Z]/.test(value) || !/[0-9]/.test(value)) return MSG.password;
    const lower = value.toLowerCase();
    if (COMMON.has(lower)) return MSG.passwordCommon;
    if (username.length >= 3 && lower.includes(username)) return MSG.passwordHasUsername;
    return undefined;
  },
  repeat(password: string, repeated: string): string | undefined {
    return password === repeated ? undefined : MSG.repeat;
  },
};

export type Strength = { level: 0 | 1 | 2 | 3 | 4; label: string };

/** 0 nothing typed, 1 Weak (a rule is not met: submit is blocked), 2 Fair, 3 Good (+ symbol or 12 characters), 4 Strong (both). */
export function passwordStrength(value: string, username = ''): Strength {
  if (value === '') return { level: 0, label: '' };
  if (validation.password(value, username) !== undefined) return { level: 1, label: 'Weak' };
  const extras = Number(/[^A-Za-z0-9]/.test(value)) + Number(value.length >= 12);
  return extras === 2 ? { level: 4, label: 'Strong' } : extras === 1 ? { level: 3, label: 'Good' } : { level: 2, label: 'Fair' };
}

export function clean(value: string): string {
  return value.trim().toLowerCase();
}

/** Like `clean`, and runs of spaces become one space. */
export function cleanName(value: string): string {
  return clean(value).replace(/\s+/g, ' ');
}

/** What the username field keeps while the person types: no capitals, spaces or other symbols. */
export function typedUsername(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9._]/g, '').slice(0, limits.username);
}

/** What the name field keeps while the person types: letters and single spaces. */
export function typedName(text: string): string {
  return text.replace(/[^\p{L} ]/gu, '').replace(/ {2,}/g, ' ').replace(/^ /, '').slice(0, limits.name);
}

export type FieldErrors<K extends string> = Partial<Record<K, string>>;

/** Keeps digits and puts the dashes of YYYY-MM-DD in while the person types. */
export function typedDate(text: string): string {
  const d = text.replace(/\D/g, '').slice(0, 8);
  return [d.slice(0, 4), d.slice(4, 6), d.slice(6)].filter(Boolean).join('-');
}

/** A real day as YYYY-MM-DD, from 1900 to today on this device. */
export function isDateOfBirth(value: string, now = new Date()): boolean {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!m) return false;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const at = new Date(y, mo - 1, d);
  return y >= 1900 && at.getFullYear() === y && at.getMonth() === mo - 1 && at.getDate() === d && at <= now;
}
