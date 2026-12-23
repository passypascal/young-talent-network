import { describe, expect, it } from 'vitest';
import { cvSuggestions, declarationState, matchTalent, rankTalents, splitList } from './workMatching';

describe('matchTalent', () => {
  const job = { required_skills: ['React', 'SQL'], work_mode: 'remote', job_type: 'full_time', min_experience_years: 3 };

  it('explains matched and missing skills without case sensitivity', () => {
    const { criteria } = matchTalent(job, { skills: ['react'], work_modes: ['remote'], contract_types: ['full_time'], experience_years: 5, availability: 'available' });
    const skills = criteria.find((c) => c.key === 'skills')!;
    expect(skills.state).toBe('match');
    expect(skills.matched).toEqual(['React']);
    expect(skills.missing).toEqual(['SQL']);
  });

  it('reports information the talent did not give as unknown, not as a gap', () => {
    const { criteria } = matchTalent(job, {});
    expect(criteria.map((c) => c.state)).toEqual(['unknown', 'unknown', 'unknown', 'unknown', 'unknown']);
  });

  it('only uses job-related criteria', () => {
    const { criteria } = matchTalent(job, { skills: ['React', 'SQL'] });
    expect(criteria.map((c) => c.key)).toEqual(['skills', 'work_mode', 'contract', 'experience', 'availability']);
  });

  it('skips criteria the job does not ask for', () => {
    expect(matchTalent({}, { availability: 'open' }).criteria.map((c) => c.key)).toEqual(['availability']);
  });
});

describe('rankTalents', () => {
  it('never removes a candidate, even with no match at all', () => {
    const ranked = rankTalents({ required_skills: ['React'] }, [
      { id: 'a', skills: ['Cooking'], availability: 'unavailable' },
      { id: 'b', skills: ['React'], availability: 'available' },
      { id: 'c' },
    ]);
    expect(ranked.map((r) => r.id)).toEqual(['b', 'a', 'c']);
    expect(ranked).toHaveLength(3);
  });
});

describe('cvSuggestions', () => {
  const activity = { courses: [{ id: 'c1', title: 'Intro to AI' }], jobs: [{ id: 'j1', title: 'Coach', organization: 'Club' }], events: [] };

  it('does not propose an activity already imported', () => {
    const out = cvSuggestions(activity, { experiences: [{ title: 'Coach', source: 'yat_work', source_ref: 'j1' }], education: [], achievements: [] });
    expect(out.map((s) => s.source_ref)).toEqual(['c1']);
  });

  it('flags a possible duplicate of a manual entry instead of hiding it', () => {
    const out = cvSuggestions(activity, { experiences: [], education: [{ degree: 'intro to ai', source: 'manual' }], achievements: [] });
    expect(out.find((s) => s.source_ref === 'c1')!.possibleDuplicate).toBe(true);
    expect(out.find((s) => s.source_ref === 'j1')!.possibleDuplicate).toBe(false);
  });
});

describe('declarationState', () => {
  it('shows a declaration as verified only once approved', () => {
    expect(declarationState(null)).toBe('declared');
    expect(declarationState({ status: 'pending' })).toBe('pending');
    expect(declarationState({ status: 'rejected' })).toBe('rejected');
    expect(declarationState({ status: 'approved' })).toBe('approved');
  });
});

describe('splitList', () => {
  it('trims, removes empties and duplicates', () => {
    expect(splitList(' React, SQL ,,React')).toEqual(['React', 'SQL']);
  });
});
