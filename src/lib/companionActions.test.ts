import { describe, expect, it } from 'vitest';
import { validateProfileProposal, allowedCompanionPaths } from '../../supabase/functions/_shared/companionActions';
describe('companion safety', () => {
  it('accepts a member biography command', () => expect(validateProfileProposal([{ field: 'bio', value: 'Photographe à Douala' }])).toEqual({ bio: 'Photographe à Douala' }));
  it('rejects profile owner changes', () => expect(() => validateProfileProposal([{ field: 'id', value: 'another-user' }])).toThrow());
  it('rejects roles and private contacts', () => { for (const field of ['role','email','phone']) expect(() => validateProfileProposal([{ field, value: 'admin' }])).toThrow(); });
  it('does not allow external or admin navigation', () => { expect(allowedCompanionPaths.includes('https://example.org')).toBe(false); expect(allowedCompanionPaths.includes('/admin')).toBe(false); });
});
import { needsConfirmation, pathsForRoles, searchPath } from '../../supabase/functions/_shared/companionActions';
describe('companion voice commands', () => {
  it('asks for confirmation before changing or publishing anything', () => {
    for (const action of ['update_profile','compose_post','compose_product','compose_event'] as const) expect(needsConfirmation(action)).toBe(true);
  });
  it('opens pages and searches without confirmation', () => {
    for (const action of ['navigate','search','admin_stats'] as const) expect(needsConfirmation(action)).toBe(false);
  });
  it('keeps administration pages away from members', () => {
    expect(pathsForRoles([]).some(p => p.startsWith('/admin'))).toBe(false);
    expect(pathsForRoles([])).toContain('/yat-coin?tab=wallet');
  });
  it('gives each staff role only its own administration pages', () => {
    expect(pathsForRoles(['moderator'])).toContain('/admin?tab=moderation');
    expect(pathsForRoles(['moderator'])).not.toContain('/admin?tab=users');
    expect(pathsForRoles(['admin'])).toContain('/admin?tab=users');
    expect(pathsForRoles(['admin'])).not.toContain('/admin?tab=superadmin');
    expect(pathsForRoles(['super_admin'])).toContain('/admin?tab=superadmin&section=advertisements');
  });
  it('sends a search to the matching Discover tab', () => expect(searchPath('events', ' sport ')).toBe('/discover?tab=events&q=sport'));
});
