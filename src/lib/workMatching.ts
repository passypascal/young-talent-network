/** YAT Work rules: job matching explanations, CV import suggestions and what counts as verified. */

export interface JobCriteria {
  required_skills?: string[] | null;
  work_mode?: string | null;
  job_type?: string | null;
  min_experience_years?: number | null;
}

export interface TalentFacts {
  skills?: string[] | null;
  work_modes?: string[] | null;
  contract_types?: string[] | null;
  experience_years?: number | null;
  availability?: string | null;
}

export type CriterionKey = 'skills' | 'work_mode' | 'contract' | 'experience' | 'availability';
/** match = meets the job criterion, gap = does not, unknown = the talent did not provide or share it. */
export type CriterionState = 'match' | 'gap' | 'unknown';

export interface Criterion {
  key: CriterionKey;
  state: CriterionState;
  matched?: string[];
  missing?: string[];
  value?: number;
  asked?: number;
}

export interface MatchResult { criteria: Criterion[]; score: number }

const norm = (s: string) => s.trim().toLowerCase();

/**
 * Explains how a talent fits a job using job-related criteria only
 * (skills, place of work, contract, relevant experience, availability).
 * It never excludes anyone: missing information is reported as "unknown".
 */
export function matchTalent(job: JobCriteria, talent: TalentFacts): MatchResult {
  const criteria: Criterion[] = [];
  const required = (job.required_skills ?? []).filter((s) => s.trim());
  if (required.length) {
    const have = new Set((talent.skills ?? []).map(norm));
    if (!have.size) criteria.push({ key: 'skills', state: 'unknown', missing: required });
    else {
      const matched = required.filter((s) => have.has(norm(s)));
      criteria.push({ key: 'skills', state: matched.length ? 'match' : 'gap', matched, missing: required.filter((s) => !have.has(norm(s))) });
    }
  }
  if (job.work_mode) {
    const modes = talent.work_modes ?? [];
    criteria.push({ key: 'work_mode', state: !modes.length ? 'unknown' : modes.includes(job.work_mode) ? 'match' : 'gap' });
  }
  if (job.job_type) {
    const types = talent.contract_types ?? [];
    criteria.push({ key: 'contract', state: !types.length ? 'unknown' : types.includes(job.job_type) ? 'match' : 'gap' });
  }
  if (typeof job.min_experience_years === 'number' && job.min_experience_years > 0) {
    const years = talent.experience_years;
    criteria.push(typeof years === 'number'
      ? { key: 'experience', state: years >= job.min_experience_years ? 'match' : 'gap', value: years, asked: job.min_experience_years }
      : { key: 'experience', state: 'unknown', asked: job.min_experience_years });
  }
  const availability = talent.availability;
  criteria.push({ key: 'availability', state: !availability ? 'unknown' : availability === 'unavailable' ? 'gap' : 'match' });

  const skills = criteria.find((c) => c.key === 'skills');
  const points = criteria.reduce((sum, c) => {
    if (c.state !== 'match') return sum;
    if (c.key === 'skills' && skills?.matched) return sum + skills.matched.length / required.length;
    return sum + 1;
  }, 0);
  return { criteria, score: criteria.length ? Math.round((points / criteria.length) * 100) : 0 };
}

/** Orders profiles by fit, best first. Every profile stays in the list. */
export function rankTalents<T extends TalentFacts>(job: JobCriteria, talents: T[]): Array<T & { match: MatchResult }> {
  return talents
    .map((t, index) => ({ ...t, match: matchTalent(job, t), index }))
    .sort((a, b) => b.match.score - a.match.score || a.index - b.index)
    .map(({ index: _index, ...rest }) => rest as T & { match: MatchResult });
}

export type CvSource = 'manual' | 'yat_learning' | 'yat_work' | 'yat_events';
export type CvTarget = 'experience' | 'education' | 'achievement';

export interface Suggestion {
  source: Exclude<CvSource, 'manual'>;
  source_ref: string;
  target: CvTarget;
  title: string;
  organization?: string | null;
  date?: string | null;
  /** A manual entry with the same title already exists: the member decides. */
  possibleDuplicate: boolean;
}

interface ExistingItem { title?: string | null; degree?: string | null; source?: string | null; source_ref?: string | null }
export interface CvActivity {
  courses: Array<{ id: string; title: string; date?: string | null }>;
  jobs: Array<{ id: string; title: string; organization?: string | null; date?: string | null }>;
  events: Array<{ id: string; title: string; date?: string | null }>;
}

/** Real YAT activity that is not in the CV yet. An activity already imported is never proposed twice. */
export function cvSuggestions(
  activity: CvActivity,
  existing: { experiences: ExistingItem[]; education: ExistingItem[]; achievements: ExistingItem[] },
): Suggestion[] {
  const build = (source: Suggestion['source'], target: CvTarget, rows: Array<{ id: string; title: string; organization?: string | null; date?: string | null }>, have: ExistingItem[]) => {
    const imported = new Set(have.filter((h) => h.source === source && h.source_ref).map((h) => h.source_ref));
    const titles = new Set(have.map((h) => norm(h.title || h.degree || '')).filter(Boolean));
    return rows.filter((r) => !imported.has(r.id)).map((r) => ({
      source, source_ref: r.id, target, title: r.title, organization: r.organization ?? null, date: r.date ?? null,
      possibleDuplicate: titles.has(norm(r.title)),
    }));
  };
  return [
    ...build('yat_work', 'experience', activity.jobs, existing.experiences),
    ...build('yat_learning', 'education', activity.courses, existing.education),
    ...build('yat_events', 'achievement', activity.events, existing.achievements),
  ];
}

export type DeclarationState = 'declared' | 'pending' | 'approved' | 'rejected';

/** A declaration is shown as verified only when a confirmation exists and is approved. */
export function declarationState(verification?: { status?: string | null } | null): DeclarationState {
  if (!verification) return 'declared';
  if (verification.status === 'approved') return 'approved';
  if (verification.status === 'rejected') return 'rejected';
  return 'pending';
}

export const CONTRACT_TYPES = ['full_time', 'part_time', 'fixed_term', 'freelance', 'internship', 'volunteer'] as const;
export const WORK_MODES = ['onsite', 'remote', 'hybrid'] as const;
export const EXPERIENCE_LEVELS = ['any', 'junior', 'mid', 'senior'] as const;
export const EMPLOYER_APPLICATION_STATUSES = ['pending', 'reviewing', 'shortlisted', 'interview', 'accepted', 'rejected'] as const;

export const splitList = (value: string): string[] =>
  Array.from(new Set(value.split(',').map((s) => s.trim()).filter(Boolean))).slice(0, 20);
