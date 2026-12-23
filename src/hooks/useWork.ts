import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

const db = supabase as any;
const must = <T,>(res: { data: T; error: any }): T => { if (res.error) throw res.error; return res.data; };

export interface PartyProfile { id: string; name: string; avatar_url: string | null; user_type: string; professional_title?: string | null }

export async function fetchParties(ids: string[]): Promise<Record<string, PartyProfile>> {
  const unique = Array.from(new Set(ids.filter(Boolean)));
  if (!unique.length) return {};
  const rows = must(await supabase.from('profiles').select('id, name, avatar_url, user_type, professional_title').in('id', unique)) ?? [];
  return Object.fromEntries(rows.map((r: any) => [r.id, r]));
}

/** Everything the CV editor needs about the signed-in member, read from their own rows. */
export function useMyCv(userId: string | null) {
  return useQuery({
    queryKey: ['work-cv', userId],
    enabled: !!userId,
    queryFn: async () => {
      const id = userId!;
      const [profile, experiences, education, achievements, verifications, prefs, mySkills, catalog, media, courses, jobs, events] = await Promise.all([
        supabase.from('profiles').select('id, name, user_type, languages, availability').eq('id', id).maybeSingle(),
        db.from('talent_experiences').select('*').eq('user_id', id).order('start_date', { ascending: false, nullsFirst: true }).order('id'),
        db.from('talent_education').select('*').eq('user_id', id).order('start_year', { ascending: false, nullsFirst: true }).order('id'),
        db.from('talent_achievements').select('*').eq('user_id', id).order('date', { ascending: false, nullsFirst: true }).order('id'),
        db.from('cv_verifications').select('*').eq('talent_id', id),
        db.from('talent_work_preferences').select('*').eq('user_id', id).maybeSingle(),
        db.from('user_skills').select('id, level, skills(id, name)').eq('user_id', id),
        supabase.from('skills').select('id, name').order('name'),
        supabase.from('talent_media').select('id', { count: 'exact', head: true }).eq('user_id', id),
        db.from('course_enrollments').select('id, enrolled_at, courses(title)').eq('student_id', id).eq('completed', true),
        db.from('job_applications').select('id, updated_at, job_postings(title, organization_id)').eq('applicant_id', id).eq('status', 'accepted'),
        db.from('event_attendees').select('id, events(title, start_date)').eq('user_id', id),
      ]);
      if (media.error) throw media.error;
      const jobRows = (must(jobs) ?? []) as any[];
      const orgs = await fetchParties(jobRows.map((j) => j.job_postings?.organization_id));
      const now = Date.now();
      return {
        profile: must(profile) as any,
        experiences: (must(experiences) ?? []) as any[],
        education: (must(education) ?? []) as any[],
        achievements: (must(achievements) ?? []) as any[],
        verifications: (must(verifications) ?? []) as any[],
        prefs: must(prefs) as any,
        skills: ((must(mySkills) ?? []) as any[]).filter((s) => s.skills),
        catalog: (must(catalog) ?? []) as Array<{ id: string; name: string }>,
        mediaCount: media.count ?? 0,
        activity: {
          courses: ((must(courses) ?? []) as any[]).filter((c) => c.courses?.title).map((c) => ({ id: c.id, title: c.courses.title, date: c.enrolled_at })),
          jobs: jobRows.filter((j) => j.job_postings?.title).map((j) => ({ id: j.id, title: j.job_postings.title, organization: orgs[j.job_postings.organization_id]?.name ?? null, date: j.updated_at })),
          events: ((must(events) ?? []) as any[]).filter((e) => e.events?.title && e.events.start_date && new Date(e.events.start_date).getTime() < now).map((e) => ({ id: e.id, title: e.events.title, date: e.events.start_date })),
        },
      };
    },
  });
}

/** Applications, invitations and spontaneous applications of the signed-in member, seen from both sides. */
export function useWorkTracking(userId: string | null) {
  return useQuery({
    queryKey: ['work-tracking', userId],
    enabled: !!userId,
    queryFn: async () => {
      const id = userId!;
      const [sent, received, contacts] = await Promise.all([
        db.from('job_applications').select('id, status, created_at, cover_letter, job_postings(id, title, location, organization_id)').eq('applicant_id', id).order('created_at', { ascending: false }).order('id').limit(100),
        db.from('job_applications').select('id, status, created_at, cover_letter, applicant_id, job_postings!inner(id, title, organization_id)').eq('job_postings.organization_id', id).order('created_at', { ascending: false }).order('id').limit(200),
        db.from('work_contacts').select('*, job_postings(title)').or(`employer_id.eq.${id},talent_id.eq.${id}`).order('created_at', { ascending: false }).order('id').limit(200),
      ]);
      const sentRows = (must(sent) ?? []) as any[];
      const receivedRows = (must(received) ?? []) as any[];
      const contactRows = (must(contacts) ?? []) as any[];
      const parties = await fetchParties([
        ...sentRows.map((r) => r.job_postings?.organization_id), ...receivedRows.map((r) => r.applicant_id),
        ...contactRows.flatMap((c) => [c.employer_id, c.talent_id]),
      ]);
      return { sent: sentRows, received: receivedRows, contacts: contactRows, parties };
    },
  });
}

export function useEmployerJobs(userId: string | null) {
  return useQuery({
    queryKey: ['work-jobs', userId],
    enabled: !!userId,
    queryFn: async () => (must(await db.from('job_postings').select('*').eq('organization_id', userId).order('created_at', { ascending: false }).order('id').limit(100)) ?? []) as any[],
  });
}

export function useVerificationQueue(scope: 'org' | 'admin', enabled: boolean) {
  return useQuery({
    queryKey: ['work-verification-queue', scope],
    enabled,
    queryFn: async () => (must(await db.rpc('cv_verification_queue', { _scope: scope })) ?? []) as any[],
  });
}

/** True when the signed-in organisation holds the organisation badge granted by the YAT team. */
export function useIsVerifiedOrg(userId: string | null) {
  return useQuery({
    queryKey: ['work-verified-org', userId],
    enabled: !!userId,
    queryFn: async () => {
      const { count, error } = await supabase.from('profile_badges').select('id', { count: 'exact', head: true }).eq('user_id', userId!).eq('badge_type', 'organization');
      if (error) throw error;
      return (count ?? 0) > 0;
    },
  });
}

/** Organisations of the verified directory whose name contains the search text. */
export async function searchVerifiedOrganizations(term: string): Promise<PartyProfile[]> {
  const badges = must(await supabase.from('profile_badges').select('user_id').eq('badge_type', 'organization').limit(1000)) ?? [];
  const ids = badges.map((b: any) => b.user_id);
  if (!ids.length) return [];
  let query = supabase.from('profiles').select('id, name, avatar_url, user_type').in('id', ids).eq('user_type', 'organization').order('name').limit(8);
  if (term.trim()) query = query.ilike('name', `%${term.trim().replace(/[%_]/g, '')}%`);
  return (must(await query) ?? []) as PartyProfile[];
}

export async function openConversation(otherUserId: string): Promise<string> {
  const { data, error } = await supabase.rpc('create_conversation_with_participant', { _other_user_id: otherUserId });
  if (error) throw error;
  return data as string;
}
