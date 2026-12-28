import {resolveMedia} from '@/lib/mediaLibrary';
import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

/** Signed-in user id, kept in sync with the session. `ready` is false until the session is known. */
export function useAuthUserId() {
  const [state, setState] = useState<{ userId: string | null; ready: boolean }>({ userId: null, ready: false });
  useEffect(() => {
    let active = true;
    supabase.auth.getSession().then(({ data }) => { if (active) setState({ userId: data.session?.user?.id ?? null, ready: true }); });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_e, session) => {
      if (active) setState({ userId: session?.user?.id ?? null, ready: true });
    });
    return () => { active = false; subscription.unsubscribe(); };
  }, []);
  return state;
}

const must = <T,>(res: { data: T; error: any }): T => { if (res.error) throw res.error; return res.data; };

/** The member's own verification requests and granted badges. */
export function useVerification(userId: string | null) {
  return useQuery({
    queryKey: ['verification', userId],
    enabled: !!userId,
    queryFn: async () => {
      const [requests, badges] = await Promise.all([
        supabase.from('verification_requests').select('id, badge_type, status, admin_notes, created_at, reviewed_at').eq('user_id', userId!).order('created_at', { ascending: false }),
        supabase.from('profile_badges').select('id, badge_type, created_at').eq('user_id', userId!).order('created_at', { ascending: true }),
      ]);
      return { requests: must(requests) ?? [], badges: must(badges) ?? [] };
    },
  });
}

/** Everything the Talent Dashboard shows about the signed-in member, read from their real rows. */
export function useTalentDashboard(userId: string | null) {
  return useQuery({
    queryKey: ['talent-dashboard', userId],
    enabled: !!userId,
    queryFn: async () => {
      const id = userId!;
      const [profile, connections, jobApps, missionApps, experiences, enrollments, teaching, attending, organized, streams, videos, contracts, org] = await Promise.all([
        supabase.from('profiles').select('id, name, user_type, location, city, country, availability, professional_title').eq('id', id).maybeSingle(),
        supabase.from('connections').select('id', { count: 'exact', head: true }).eq('status', 'accepted').or(`user_id.eq.${id},connected_user_id.eq.${id}`),
        supabase.from('job_applications').select('id, status, created_at, job_postings(id, title, location, job_type)').eq('applicant_id', id).order('created_at', { ascending: false }),
        supabase.from('talent_request_applications').select('id, status, created_at, talent_requests(id, title)').eq('applicant_id', id).order('created_at', { ascending: false }),
        supabase.from('talent_experiences').select('id, title, organization, city, country, start_date, end_date, is_current').eq('user_id', id).order('start_date', { ascending: false }),
        supabase.from('course_enrollments').select('id, progress, completed, enrolled_at, courses(id, title, level, category)').eq('student_id', id).order('enrolled_at', { ascending: false }),
        supabase.from('courses').select('id, title, level, category, created_at').eq('instructor_id', id).order('created_at', { ascending: false }),
        supabase.from('event_attendees').select('id, status, created_at, events(id, title, start_date, location, is_virtual)').eq('user_id', id).order('created_at', { ascending: false }),
        supabase.from('events').select('id, title, start_date, location, attendees_count').eq('organizer_id', id).order('start_date', { ascending: false }),
        supabase.from('live_streams').select('id, title, category, is_live, viewer_count, started_at, created_at').eq('streamer_id', id).order('created_at', { ascending: false }),
        supabase.from('talent_media').select('id, title, url, created_at, storage_path, cover_path').eq('user_id', id).eq('media_type', 'video').order('created_at', { ascending: false }),
        supabase.from('agent_talent_contracts').select('id, agent_id, status, start_date, end_date').eq('talent_id', id).order('created_at', { ascending: false }),
        supabase.from('organization_profiles').select('id, company_name, industry, verified').eq('user_id', id).maybeSingle(),
      ]);
      if (connections.error) throw connections.error;
      const contractRows = (must(contracts) ?? []) as any[];
      let agentNames: Record<string, string> = {};
      const agentIds = Array.from(new Set(contractRows.map((c) => c.agent_id)));
      if (agentIds.length) {
        const rows = must(await supabase.from('profiles').select('id, name').in('id', agentIds)) ?? [];
        agentNames = Object.fromEntries(rows.map((r: any) => [r.id, r.name]));
      }
      return {
        profile: must(profile) as any,
        connectionsCount: connections.count ?? 0,
        jobApplications: (must(jobApps) ?? []) as any[],
        missionApplications: (must(missionApps) ?? []) as any[],
        experiences: (must(experiences) ?? []) as any[],
        enrollments: (must(enrollments) ?? []) as any[],
        teaching: (must(teaching) ?? []) as any[],
        attending: (must(attending) ?? []) as any[],
        organized: (must(organized) ?? []) as any[],
        streams: (must(streams) ?? []) as any[],
        videos: await Promise.all((must(videos) ?? []).map(resolveMedia)),
        contracts: contractRows.map((c) => ({ ...c, agent_name: agentNames[c.agent_id] ?? null })),
        organization: must(org) as any,
      };
    },
  });
}

export type TalentDashboardData = NonNullable<ReturnType<typeof useTalentDashboard>['data']>;
