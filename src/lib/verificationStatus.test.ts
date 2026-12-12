import { describe, expect, it } from 'vitest';
import { hasPendingRequest, validatedBadges, verificationState } from './verificationStatus';

describe('validated profile information', () => {
  it('shows nothing as validated without a granted badge', () => {
    expect(verificationState([], [])).toBe('none');
    expect(validatedBadges([])).toEqual([]);
  });

  it('does not treat a pending request as validated', () => {
    expect(verificationState([{ status: 'pending', created_at: '2026-01-02' }], [])).toBe('pending');
  });

  it('does not treat an approved request as validated once the badge is gone', () => {
    expect(verificationState([{ status: 'approved', created_at: '2026-01-02' }], [])).toBe('none');
  });

  it('is verified as soon as a badge is granted, even with a newer pending request', () => {
    const requests = [{ status: 'pending', created_at: '2026-03-01' }];
    expect(verificationState(requests, [{ badge_type: 'talent' }])).toBe('approved');
    expect(hasPendingRequest(requests)).toBe(true);
  });

  it('follows the most recent request', () => {
    expect(verificationState([
      { status: 'rejected', created_at: '2026-01-01' },
      { status: 'info_requested', created_at: '2026-02-01' },
    ], [])).toBe('info_requested');
  });

  it('ignores unknown badge types and duplicates', () => {
    expect(validatedBadges([{ badge_type: 'talent' }, { badge_type: 'talent' }, { badge_type: 'made-up' }])).toEqual([{ badge_type: 'talent' }]);
  });
});
