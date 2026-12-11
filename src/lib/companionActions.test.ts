import { describe, expect, it } from 'vitest';
import { validateProfileProposal, allowedCompanionPaths } from '../../supabase/functions/_shared/companionActions';
describe('companion safety', () => {
  it('accepts a member biography command', () => expect(validateProfileProposal([{ field: 'bio', value: 'Photographe à Douala' }])).toEqual({ bio: 'Photographe à Douala' }));
  it('rejects profile owner changes', () => expect(() => validateProfileProposal([{ field: 'id', value: 'another-user' }])).toThrow());
  it('rejects roles and private contacts', () => { for (const field of ['role','email','phone']) expect(() => validateProfileProposal([{ field, value: 'admin' }])).toThrow(); });
  it('does not allow external or admin navigation', () => { expect(allowedCompanionPaths.includes('https://example.org')).toBe(false); expect(allowedCompanionPaths.includes('/admin')).toBe(false); });
});
