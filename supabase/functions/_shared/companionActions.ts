export const companionActionTypes = ['none','navigate','update_profile','search','compose_post','compose_product','compose_event'] as const;
export type CompanionProposal = { reply: string; action: typeof companionActionTypes[number]; path: string; query: string; draft: string; patch: { field: string; value: string }[] };
export const allowedCompanionPaths = ['/feed','/profile','/messages','/friends','/discover','/communities','/marketplace','/talent-marketplace','/events','/learning','/work','/shorts','/music','/notifications','/assistant'];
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
    if (!companionActionTypes.some(action => action === p.action) || !Array.isArray(p.patch) || p.patch.length > 7) throw new Error('Invalid action');
    const patch = p.patch.map((item: unknown) => {
      if (!item || typeof item !== 'object') throw new Error('Invalid patch');
      const entry = item as Record<string, unknown>;
      if (typeof entry.field !== 'string' || typeof entry.value !== 'string') throw new Error('Invalid patch');
      return { field: entry.field, value: entry.value };
    });
    // All properties have been narrowed and action was checked against the closed list.
    return { reply: String(p.reply), path: String(p.path), query: String(p.query), draft: String(p.draft), action: p.action as CompanionProposal['action'], patch };
  },
};
