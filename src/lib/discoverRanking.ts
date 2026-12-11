import type { SavedType } from '@/hooks/useSavedItems';

export interface MyProfile { id: string; city: string | null; country: string | null; sport_type: string | null; languages: string[] | null; professional_title: string | null; }
export interface DiscoverItem {
  type: SavedType; id: string; title: string; sub: string; image?: string | null; link: string; date: string;
  country?: string | null; city?: string | null; field?: string | null; languages?: string[] | null; skills?: string[] | null;
  location?: string | null; startsAt?: string; reasons?: string[]; score?: number;
}

const norm = (s?: string | null) => (s ?? '').trim().toLowerCase();

/** Score each item against the viewer's own profile and record the human-readable reasons (translation keys). */
export function rankItems(items: DiscoverItem[], me: MyProfile | null, byRelevance: boolean, now = Date.now()): DiscoverItem[] {
  const scored = items.map(it => {
    const reasons: string[] = []; let score = 0;
    if (me) {
      const myCountry = norm(me.country), myCity = norm(me.city), myField = norm(me.sport_type);
      const place = `${norm(it.location)} ${norm(it.sub)}`;
      if (myCity && (norm(it.city) === myCity || place.includes(myCity))) { score += 3; reasons.push('sameCity'); }
      else if (myCountry && (norm(it.country) === myCountry || place.includes(myCountry))) { score += 2; reasons.push('sameCountry'); }
      if (myField) {
        if (norm(it.field) === myField) { score += 3; reasons.push('sameField'); }
        else if ((it.skills ?? []).some(s => norm(s).includes(myField)) || norm(it.title).includes(myField)) { score += 2; reasons.push('matchesSkills'); }
      }
      const mine = (me.languages ?? []).map(norm);
      if (mine.length && (it.languages ?? []).some(l => mine.includes(norm(l)))) { score += 1; reasons.push('sharedLang'); }
    }
    if (it.startsAt) { const days = (new Date(it.startsAt).getTime() - now) / 864e5; if (days >= 0 && days <= 14) { score += 1; reasons.push('upcoming'); } }
    return { ...it, score, reasons };
  });
  const byDate = (a: DiscoverItem, b: DiscoverItem) => new Date(b.date).getTime() - new Date(a.date).getTime();
  return scored.sort(byRelevance ? (a, b) => (b.score! - a.score!) || byDate(a, b) : byDate);
}
