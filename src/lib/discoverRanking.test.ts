import { describe, it, expect } from 'vitest';
import { rankItems, DiscoverItem, MyProfile } from './discoverRanking';

const me: MyProfile = { id: 'me', city: 'Dakar', country: 'Senegal', sport_type: 'Football', languages: ['fr'], professional_title: null };
const base = (o: Partial<DiscoverItem>): DiscoverItem => ({ type: 'talent', id: Math.random().toString(), title: 'X', sub: '', link: '/', date: '2026-01-01', ...o });

describe('discover recommendations', () => {
  it('explains why an item is suggested (same city, same field)', () => {
    const [r] = rankItems([base({ city: 'Dakar', field: 'football' })], me, true);
    expect(r.reasons).toEqual(['sameCity', 'sameField']);
  });
  it('puts matching items before unrelated ones when sorted by relevance', () => {
    const out = rankItems([base({ id: 'far', country: 'Brazil', date: '2026-06-01' }), base({ id: 'near', country: 'Senegal' })], me, true);
    expect(out.map(i => i.id)).toEqual(['near', 'far']);
  });
  it('keeps newest first when sorted by date', () => {
    const out = rankItems([base({ id: 'old', country: 'Senegal', date: '2025-01-01' }), base({ id: 'new', date: '2026-06-01' })], me, false);
    expect(out.map(i => i.id)).toEqual(['new', 'old']);
  });
  it('gives no reasons without a profile', () => {
    expect(rankItems([base({ city: 'Dakar' })], null, true)[0].reasons).toEqual([]);
  });
});
