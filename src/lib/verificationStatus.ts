export type VerificationState = 'none' | 'pending' | 'info_requested' | 'rejected' | 'approved';

export interface VerificationRequestLike { status: string; created_at: string }
export interface GrantedBadgeLike { badge_type: string; created_at?: string | null }

export const KNOWN_BADGE_TYPES = ['talent', 'agent', 'organization', 'recruiter', 'mentor', 'sponsor'];

/** Only badges actually granted by the team count as validated; one entry per known type. */
export function validatedBadges<T extends GrantedBadgeLike>(badges: T[] | null | undefined): T[] {
  const seen = new Set<string>();
  return (badges ?? []).filter((b) => {
    if (!KNOWN_BADGE_TYPES.includes(b.badge_type) || seen.has(b.badge_type)) return false;
    seen.add(b.badge_type);
    return true;
  });
}

/**
 * Overall verification state of a member.
 * A granted badge means verified. Otherwise the most recent request decides,
 * and an approved request without a badge (badge withdrawn) is not shown as verified.
 */
export function verificationState(
  requests: VerificationRequestLike[] | null | undefined,
  badges: GrantedBadgeLike[] | null | undefined,
): VerificationState {
  if (validatedBadges(badges).length > 0) return 'approved';
  const latest = [...(requests ?? [])].sort((a, b) => b.created_at.localeCompare(a.created_at))[0];
  if (!latest) return 'none';
  if (latest.status === 'pending' || latest.status === 'info_requested' || latest.status === 'rejected') return latest.status;
  return 'none';
}

/** True when a request is still waiting for the team, whatever the badges already granted. */
export function hasPendingRequest(requests: VerificationRequestLike[] | null | undefined): boolean {
  return (requests ?? []).some((r) => r.status === 'pending' || r.status === 'info_requested');
}
