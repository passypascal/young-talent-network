import {resolveMedia} from '@/lib/mediaLibrary';
import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, ExternalLink, Search, UserPlus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import DataState from '@/components/DataState';
import { supabase } from '@/integrations/supabase/client';
import { useStaffPermissions } from '@/hooks/useStaffPermissions';
import { usePA } from '@/i18n/profileAdmin';
import { PUBLIC_PROFILE_COLUMNS, getProfileContacts } from '@/lib/profileContact';
import InfoForm from './InfoForm';
import CvSection from './CvSection';
import PostsSection from './PostsSection';
import FilesSection from './FilesSection';
import AccountCard from './AccountCard';
import HistoryPanel from './HistoryPanel';
import CreateProfileDialog from './CreateProfileDialog';
import { adminProfileKey, db } from './shared';

const PAGE = 20;
const LIST_COLUMNS = 'id, name, avatar_url, user_type, city, country, professional_title';
const VIEWS = ['info', 'cv', 'posts', 'files', 'account', 'history'];
const must = <T,>(res: { data: T; error: any }): T => { if (res.error) throw res.error; return res.data; };

const MemberWorkspace: React.FC<{ userId: string; actorId: string; onBack: () => void; onManageRoles: () => void }> = ({ userId, actorId, onBack, onManageRoles }) => {
  const { tp } = usePA();
  const [params, setParams] = useSearchParams();
  const view = VIEWS.includes(params.get('view') ?? '') ? params.get('view')! : 'info';
  const member = useQuery({
    queryKey: adminProfileKey(userId),
    queryFn: async () => {
      const [profile, experiences, education, achievements, media, posts, contacts] = await Promise.all([
        supabase.from('profiles').select(PUBLIC_PROFILE_COLUMNS).eq('id', userId).maybeSingle(),
        db.from('talent_experiences').select('*').eq('user_id', userId).order('start_date', { ascending: false, nullsFirst: true }).order('id'),
        db.from('talent_education').select('*').eq('user_id', userId).order('start_year', { ascending: false, nullsFirst: true }).order('id'),
        db.from('talent_achievements').select('*').eq('user_id', userId).order('date', { ascending: false, nullsFirst: true }).order('id'),
        db.from('talent_media').select('id, media_type, url, title, category, created_at, storage_path,cover_path').eq('user_id', userId).in('category', ['cv', 'document']).order('created_at', { ascending: false }).order('id'),
        db.from('posts').select('id, content, status, created_at').eq('user_id', userId).eq('publication_identity', 'personal').order('created_at', { ascending: false }).order('id').limit(30),
        getProfileContacts([userId]),
      ]);
      const row = must(profile) as unknown as Record<string, any> | null;
      return {
        profile: (row ? { ...row, phone: contacts[userId]?.phone ?? null } : null) as Record<string, any> | null,
        experiences: (must(experiences) ?? []) as any[], education: (must(education) ?? []) as any[], achievements: (must(achievements) ?? []) as any[],
        documents: await Promise.all(((must(media) ?? []) as any[]).map(resolveMedia)), posts: (must(posts) ?? []) as any[],
      };
    },
  });
  const data = member.data;
  const profile = data?.profile;
  const setView = (v: string) => setParams((prev) => { const next = new URLSearchParams(prev); next.set('view', v); return next; }, { replace: true });

  return (
    <div className="space-y-4">
      <Button variant="ghost" size="sm" className="gap-1" onClick={onBack}><ArrowLeft className="h-4 w-4 rtl:rotate-180" />{tp('backToSearch')}</Button>
      <DataState loading={member.isLoading} error={member.isError ? (member.error as Error).message : null} onRetry={() => void member.refetch()} empty={!member.isLoading && !member.isError && !profile} emptyTitle={tp('memberNotFound')}>
        {profile && data && (
          <>
            <div className="flex flex-wrap items-center gap-3 rounded-lg border bg-card p-4">
              <Avatar className="h-14 w-14"><AvatarImage src={profile.avatar_url ?? undefined} alt="" /><AvatarFallback>{(profile.name || '?').slice(0, 2).toUpperCase()}</AvatarFallback></Avatar>
              <div className="min-w-0 flex-1">
                <h3 className="truncate text-lg font-semibold">{profile.name || tp('unnamed')}</h3>
                <p className="text-sm text-muted-foreground">{[profile.professional_title, profile.city, profile.country].filter(Boolean).join(' · ') || tp('emptyValue')}</p>
              </div>
              <Badge variant="secondary">{tp(`type.${profile.user_type}`)}</Badge>
              <Button asChild variant="outline" size="sm" className="gap-1"><Link to={`/talent/${userId}`} target="_blank" rel="noreferrer"><ExternalLink className="h-4 w-4" />{tp('viewPublic')}</Link></Button>
            </div>
            <Tabs value={view} onValueChange={setView} className="space-y-4">
              <TabsList className="h-auto flex-wrap justify-start">
                {VIEWS.map((v) => <TabsTrigger key={v} value={v}>{tp(`tab${v[0].toUpperCase()}${v.slice(1)}`)}</TabsTrigger>)}
              </TabsList>
              <TabsContent value="info"><InfoForm userId={userId} profile={profile} /></TabsContent>
              <TabsContent value="cv" className="space-y-4">
                <CvSection type="experience" userId={userId} rows={data.experiences} />
                <CvSection type="education" userId={userId} rows={data.education} />
                <CvSection type="achievement" userId={userId} rows={data.achievements} />
              </TabsContent>
              <TabsContent value="posts"><PostsSection userId={userId} name={profile.name || tp('unnamed')} posts={data.posts} /></TabsContent>
              <TabsContent value="files"><FilesSection userId={userId} actorId={actorId} profile={profile} documents={data.documents} /></TabsContent>
              <TabsContent value="account"><AccountCard userId={userId} name={profile.name || tp('unnamed')} onManageRoles={onManageRoles} /></TabsContent>
              <TabsContent value="history"><HistoryPanel userId={userId} /></TabsContent>
            </Tabs>
          </>
        )}
      </DataState>
    </div>
  );
};

/** Profile management space of the administration. Shown to the super administrator only; the database enforces the same rule. */
const ProfileManager: React.FC<{ onManageRoles: () => void }> = ({ onManageRoles }) => {
  const { tp } = usePA();
  const staff = useStaffPermissions();
  const [params, setParams] = useSearchParams();
  const memberId = params.get('member');
  const q = params.get('q') ?? '';
  const [term, setTerm] = useState(q);
  const [limit, setLimit] = useState(PAGE);
  const [creating, setCreating] = useState(false);
  const patch = (changes: Record<string, string | null>) => setParams((prev) => {
    const next = new URLSearchParams(prev);
    Object.entries(changes).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    return next;
  }, { replace: true });

  useEffect(() => {
    if (term === q) return;
    const timer = window.setTimeout(() => { setLimit(PAGE); patch({ q: term.trim() || null }); }, 350);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [term]);

  const results = useQuery({
    queryKey: ['admin-profile-search', q, limit],
    enabled: staff.isSuperAdmin && !memberId,
    queryFn: async () => {
      if (q.includes('@')) {
        const found = (must(await db.rpc('find_profile_by_email', { _email: q })) ?? []) as any[];
        return { rows: found, more: false };
      }
      let query = supabase.from('profiles').select(LIST_COLUMNS).order('name').order('id').limit(limit + 1);
      if (q) query = query.ilike('name', `%${q.replace(/[%_]/g, '')}%`);
      const rows = (must(await query) ?? []) as any[];
      return { rows: rows.slice(0, limit), more: rows.length > limit };
    },
  });

  if (staff.loading) return <DataState loading />;
  if (!staff.isSuperAdmin || !staff.userId) return <DataState empty emptyTitle={tp('superOnly')} emptyDescription={tp('superOnlyDesc')} />;
  if (memberId) return <MemberWorkspace userId={memberId} actorId={staff.userId} onBack={() => patch({ member: null, view: null })} onManageRoles={onManageRoles} />;

  const rows = results.data?.rows ?? [];
  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-3 space-y-0">
        <div><CardTitle className="text-lg">{tp('title')}</CardTitle><CardDescription className="mt-1">{tp('subtitle')}</CardDescription></div>
        <Button className="gap-1" onClick={() => setCreating(true)}><UserPlus className="h-4 w-4" />{tp('createProfile')}</Button>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="space-y-1">
          <Label htmlFor="pa-search">{tp('searchLabel')}</Label>
          <div className="relative"><Search className="absolute start-3 top-2.5 h-4 w-4 text-muted-foreground" aria-hidden="true" /><Input id="pa-search" type="search" className="ps-9" placeholder={tp('searchPlaceholder')} value={term} onChange={(e) => setTerm(e.target.value)} /></div>
        </div>
        <DataState loading={results.isLoading} error={results.isError ? (results.error as Error).message : null} onRetry={() => void results.refetch()} empty={rows.length === 0} emptyTitle={tp('noResult')} emptyDescription={q ? tp('noResultDesc') : undefined}>
          <ul className="divide-y rounded-md border">
            {rows.map((r) => (
              <li key={r.id}>
                <button type="button" className="flex w-full items-center gap-3 p-3 text-start hover:bg-muted/50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring" onClick={() => patch({ member: r.id })}>
                  <Avatar className="h-10 w-10"><AvatarImage src={r.avatar_url ?? undefined} alt="" /><AvatarFallback>{(r.name || '?').slice(0, 2).toUpperCase()}</AvatarFallback></Avatar>
                  <span className="min-w-0 flex-1"><span className="block truncate font-medium">{r.name || tp('unnamed')}</span><span className="block truncate text-xs text-muted-foreground">{[r.professional_title, r.city, r.country].filter(Boolean).join(' · ')}</span></span>
                  <Badge variant="outline">{tp(`type.${r.user_type}`)}</Badge>
                </button>
              </li>
            ))}
          </ul>
          {results.data?.more && <Button variant="outline" className="w-full" onClick={() => setLimit((l) => l + PAGE)}>{tp('showMore')}</Button>}
        </DataState>
      </CardContent>
      <CreateProfileDialog open={creating} onClose={() => setCreating(false)} onCreated={(id) => patch({ member: id, view: 'info' })} />
    </Card>
  );
};

export default ProfileManager;
