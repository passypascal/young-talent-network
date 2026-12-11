import { describe, expect, it } from 'vitest';
import { resolveContentOwner } from './contentIdentity';
describe('content ownership', () => {
  it('allows members to create under their own name', () => expect(resolveContentOwner('member', { identity: 'personal', ownerId: null }, false)).toBe('member'));
  it('allows administrators to create products for another member', () => expect(resolveContentOwner('admin', { identity: 'personal', ownerId: 'seller' }, true)).toBe('seller'));
  it('retains the responsible administrator for official YAT content', () => expect(resolveContentOwner('admin', { identity: 'yat', ownerId: 'seller' }, true)).toBe('admin'));
  it('rejects official content for regular members', () => expect(() => resolveContentOwner('member', { identity: 'yat', ownerId: null }, false)).toThrow());
  it('rejects delegation for regular members', () => expect(() => resolveContentOwner('member', { identity: 'personal', ownerId: 'other' }, false)).toThrow());
});
it('requires a selected member in delegated mode', () => expect(() => resolveContentOwner('admin', { identity: 'personal', ownerId: '' }, true)).toThrow());
