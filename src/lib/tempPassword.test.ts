import { describe, expect, it } from 'vitest';
import { canReceiveTemporaryPassword, checkNewPassword, generateTemporaryPassword, mustChangePassword } from '../../supabase/functions/_shared/tempPassword';

describe('temporary passwords set by the super administrator', () => {
  it('generates a different 16-character password each time, with a lower-case letter, a capital, a digit and a symbol', () => {
    const made = Array.from({ length: 200 }, generateTemporaryPassword);
    expect(new Set(made).size).toBe(200);
    made.forEach((p) => {
      expect(p).toHaveLength(16);
      expect(p).toMatch(/[a-z]/); expect(p).toMatch(/[A-Z]/); expect(p).toMatch(/[0-9]/); expect(p).toMatch(/[!#$%*+\-=?@]/);
      expect(p).not.toMatch(/[lIO01o\s]/);
    });
  });
  it('is never set on the acting account or on a super administrator account', () => {
    expect(canReceiveTemporaryPassword({ roles: [], isSelf: false })).toBe(true);
    expect(canReceiveTemporaryPassword({ roles: ['admin', 'moderator'], isSelf: false })).toBe(true);
    expect(canReceiveTemporaryPassword({ roles: ['admin', 'super_admin'], isSelf: false })).toBe(false);
    expect(canReceiveTemporaryPassword({ roles: [], isSelf: true })).toBe(false);
  });
  it('requires the change only while the protected flag is exactly true', () => {
    expect(mustChangePassword({ app_metadata: { must_change_password: true } })).toBe(true);
    expect(mustChangePassword({ app_metadata: { must_change_password: false } })).toBe(false);
    expect(mustChangePassword({ app_metadata: { must_change_password: 'true' } })).toBe(false);
    expect(mustChangePassword({ app_metadata: {} })).toBe(false);
    expect(mustChangePassword(null)).toBe(false);
  });
  it('accepts a replacement password of 8 to 72 characters that matches its confirmation', () => {
    expect(checkNewPassword('1234567', '1234567')).toBe('too_short');
    expect(checkNewPassword('12345678', '12345678')).toBeNull();
    expect(checkNewPassword('x'.repeat(73), 'x'.repeat(73))).toBe('too_long');
    expect(checkNewPassword('12345678', '12345679')).toBe('mismatch');
  });
});
