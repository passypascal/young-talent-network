export const companionActionTypes = ['none','navigate','update_profile','search','compose_post','compose_product','compose_event','admin_stats','unavailable'] as const;
export type CompanionAction = typeof companionActionTypes[number];
export const searchTargets = ['talents','news','events','courses','opportunities','media'] as const;
export type SearchTarget = typeof searchTargets[number];
export type CompanionStat = { key: string; value: number | null };
export type CompanionProposal = { reply: string; action: CompanionAction; path: string; query: string; target: SearchTarget; draft: string; patch: { field: string; value: string }[]; denied?: boolean; stats?: CompanionStat[] };

// Pages every signed-in member may be sent to.
export const allowedCompanionPaths = ['/feed','/profile','/messages','/friends','/discover','/communities','/marketplace','/talent-marketplace','/events','/learning','/work','/shorts','/music','/notifications','/assistant','/talent-dashboard','/talent-dashboard?tab=settings','/advanced-search','/settings','/verification','/yat-coin','/yat-coin?tab=wallet','/yat-coin?tab=use','/yat-coin/legal','/yat-database','/karta','/live','/tv','/organizations','/calls','/media'];
// Administration pages, by the role that may open them.
export const moderatorPaths = ['/admin','/admin?tab=content','/admin?tab=moderation','/admin?tab=journal'];
export const adminPaths = ['/admin?tab=users','/admin?tab=events','/admin?tab=communities','/admin?tab=marketplace','/admin?tab=ads','/admin?tab=verification'];
export const superAdminPaths = ['/admin?tab=superadmin','/admin?tab=superadmin&section=advertisements'];
export const allStaffPaths = [...moderatorPaths, ...adminPaths, ...superAdminPaths];

export function isAdminRole(roles: string[]) { return roles.includes('admin') || roles.includes('super_admin'); }
export function pathsForRoles(roles: string[]) {
  const paths = [...allowedCompanionPaths];
  if (isAdminRole(roles) || roles.includes('moderator')) paths.push(...moderatorPaths);
  if (isAdminRole(roles)) paths.push(...adminPaths);
  if (roles.includes('super_admin')) paths.push(...superAdminPaths);
  return paths;
}
// Anything that changes or publishes information waits for an explicit confirmation.
export function needsConfirmation(action: CompanionAction) {
  return action === 'update_profile' || action === 'compose_post' || action === 'compose_product' || action === 'compose_event';
}
export function searchPath(target: SearchTarget, query: string) {
  return `/discover?tab=${target}&q=${encodeURIComponent(query.trim().slice(0, 120))}`;
}

export function validateProfileProposal(patch: { field: string; value: string }[]) {
  const limits: Record<string, number> = { name: 120, bio: 2000, about_me: 5000, city: 120, country: 120, professional_title: 200, website: 500 };
  const result: Partial<Record<'name' | 'bio' | 'about_me' | 'city' | 'country' | 'professional_title' | 'website', string>> = {};
  if (!patch.length || patch.length > 7) throw new Error('Invalid profile change');
  for (const { field, value } of patch) {
    if (!(field in limits) || typeof value !== 'string' || value.length > limits[field]) throw new Error('Invalid profile field');
    if (field === 'name' && !value.trim()) throw new Error('Name required');
    if (field === 'website' && !/^https?:\/\//i.test(value)) throw new Error('Invalid website');
    Object.assign(result, { [field]: value });
  }
  return result;
}
export const companionProposalSchema = {
  parse(value: unknown): CompanionProposal {
    if (!value || typeof value !== 'object') throw new Error('Invalid proposal');
    const p = value as Record<string, unknown>;
    for (const field of ['reply','path','query','draft']) if (typeof p[field] !== 'string' || String(p[field]).length > 20000) throw new Error('Invalid text');
    const action = companionActionTypes.find(a => a === p.action);
    if (!action || !Array.isArray(p.patch) || p.patch.length > 7) throw new Error('Invalid action');
    const patch = p.patch.map((item: unknown) => {
      if (!item || typeof item !== 'object') throw new Error('Invalid patch');
      const entry = item as Record<string, unknown>;
      if (typeof entry.field !== 'string' || typeof entry.value !== 'string') throw new Error('Invalid patch');
      return { field: entry.field, value: entry.value };
    });
    const target = searchTargets.find(t => t === p.target) ?? 'talents';
    const stats = Array.isArray(p.stats) ? p.stats.flatMap((item: unknown) => {
      const entry = item as Record<string, unknown> | null;
      if (!entry || typeof entry.key !== 'string') return [];
      return [{ key: entry.key, value: typeof entry.value === 'number' ? entry.value : null }];
    }) : undefined;
    return { reply: String(p.reply), path: String(p.path), query: String(p.query), draft: String(p.draft), action, target, patch, denied: p.denied === true, stats };
  },
};
