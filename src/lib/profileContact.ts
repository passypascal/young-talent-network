import { supabase } from "@/integrations/supabase/client";

/** Columns of public.profiles readable by any client. email/phone are private: use getProfileContacts. */
export const PUBLIC_PROFILE_COLUMNS =
  "id, user_type, name, avatar_url, bio, location, website, created_at, updated_at, birthday, country, city, sport_type, category_id, cover_photo_url, platform_rating, rating_count, latitude, longitude, professional_title, languages, talent_level, availability, about_me";

export type ProfileContact = { id: string; email: string | null; phone: string | null };

/** Returns email/phone only for profiles the server allows the caller to see. */
export async function getProfileContacts(ids: string[]): Promise<Record<string, ProfileContact>> {
  const unique = Array.from(new Set(ids.filter(Boolean)));
  if (!unique.length) return {};
  const { data, error } = await supabase.rpc("get_profiles_contact", { _ids: unique });
  if (error || !data) return {};
  return Object.fromEntries((data as ProfileContact[]).map((c) => [c.id, c]));
}

export async function withContact<T extends { id: string }>(profile: T | null): Promise<(T & Partial<ProfileContact>) | null> {
  if (!profile) return profile;
  const c = (await getProfileContacts([profile.id]))[profile.id];
  return { ...profile, email: c?.email ?? null, phone: c?.phone ?? null };
}
