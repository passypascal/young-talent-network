// Rules for temporary passwords set by the super administrator. Shared by the account functions and the app (tested).

const LOWER = 'abcdefghijkmnpqrstuvwxyz';
const UPPER = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const DIGIT = '23456789';
const SYMBOL = '!#$%*+-=?@';
const ALL = LOWER + UPPER + DIGIT + SYMBOL;
export const TEMPORARY_PASSWORD_LENGTH = 16;
export const MIN_PASSWORD_LENGTH = 8;
export const MAX_PASSWORD_LENGTH = 72;

const pick = (alphabet: string): string => {
  // Rejection sampling keeps every character equally likely.
  const limit = 256 - (256 % alphabet.length);
  const byte = new Uint8Array(1);
  do { crypto.getRandomValues(byte); } while (byte[0] >= limit);
  return alphabet[byte[0] % alphabet.length];
};

/** A random 16-character password without look-alike characters, holding a lower-case letter, a capital, a digit and a symbol. */
export function generateTemporaryPassword(): string {
  const chars = [pick(LOWER), pick(UPPER), pick(DIGIT), pick(SYMBOL)];
  while (chars.length < TEMPORARY_PASSWORD_LENGTH) chars.push(pick(ALL));
  // Fisher–Yates shuffle with unbiased indexes
  for (let i = chars.length - 1; i > 0; i--) {
    const range = i + 1;
    const limit = 256 - (256 % range);
    const byte = new Uint8Array(1);
    do { crypto.getRandomValues(byte); } while (byte[0] >= limit);
    const j = byte[0] % range;
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join('');
}

/** Who may receive a temporary password: never the acting administrator, never a super administrator account. */
export const canReceiveTemporaryPassword = (target: { roles: string[]; isSelf: boolean }): boolean =>
  !target.isSelf && !target.roles.includes('super_admin');

/** Checks the password a holder chooses to replace the temporary one. Returns an error code, or null when acceptable. */
export function checkNewPassword(password: string, confirmation?: string): 'too_short' | 'too_long' | 'mismatch' | null {
  if (password.length < MIN_PASSWORD_LENGTH) return 'too_short';
  if (password.length > MAX_PASSWORD_LENGTH) return 'too_long';
  if (confirmation !== undefined && confirmation !== password) return 'mismatch';
  return null;
}

/** The flag kept in the account's protected data (not editable by the holder). */
export const mustChangePassword = (user: { app_metadata?: Record<string, unknown> } | null | undefined): boolean =>
  user?.app_metadata?.must_change_password === true;
