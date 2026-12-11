import ContentIdentitySelector from '@/components/admin/ContentIdentitySelector';
import { ContentIdentity, resolveContentOwner } from '@/lib/contentIdentity';
import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import Navbar from '@/components/Navbar';
import PostCard from '@/components/PostCard';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { ArrowLeft, Lock, Users, Calendar, GraduationCap, Briefcase, Megaphone, Settings } from 'lucide-react';
import { toast } from 'sonner';
import { useConnectedT } from '@/i18n/connected';
import { useConnectedT2 } from '@/i18n/connected2';

const NONE = '__none';

const CommunityDetail: React.FC = () => {
  const { id = '' } = useParams();
  const tr = useConnectedT(); const t2 = useConnectedT2();
  const qc = useQueryClient();
  const [userId, setUserId] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [identity, setIdentity] = useState<ContentIdentity>({ identity: 'personal', ownerId: null });
  const [linkEvent, setLinkEvent] = useState(NONE);
  const [confirm, setConfirm] = useState<null | { kind: 'publish' } | { kind: 'join' } | { kind: 'remove'; memberId: string }>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [edit, setEdit] = useState({ name: '', image_url: '', description: '', rules: '', topics: '', language: '', country: '' });

  useEffect(() => { supabase.auth.getSession().then(({ data }) => setUserId(data.session?.user.id ?? null)); }, []);

  const communityQ = useQuery({
    queryKey: ['community', id],
    queryFn: async () => {
      const { data, error } = await supabase.from('communities').select('*').eq('id', id).maybeSingle();
      if (error) throw error; return data;
    },
  });
  const c = communityQ.data;

  const membersQ = useQuery({
    queryKey: ['community-members', id, userId],
    enabled: !!userId && !!c,
    queryFn: async () => {
      const { data, error } = await supabase.from('community_members').select('id,user_id,role,joined_at,profile:profiles(id,name,avatar_url)').eq('community_id', id).order('joined_at');
      if (error) throw error; return data as any[];
    },
  });
  const me = membersQ.data?.find(m => m.user_id === userId);
  const isCreator = !!c && c.creator_id === userId;
  const isMember = isCreator || !!me;
  const roleQ = useQuery({ queryKey: ['community-role', id, userId], enabled: !!userId, queryFn: async () => { const { data, error } = await supabase.rpc('community_role', { _community: id }); if (error) throw error; return data; } });
  const myRole = roleQ.data;
  const canPublish = isMember || myRole === 'admin';
  const canManage = myRole === 'admin' || myRole === 'moderator';

  const postsQ = useQuery({
    queryKey: ['community-posts', id],
    enabled: !!c,
    queryFn: async () => {
      const { data, error } = await supabase.from('posts').select('*, profiles!posts_user_id_fkey(name, avatar_url, user_type)').eq('community_id', id).order('created_at', { ascending: false }).limit(50);
      if (error) throw error; return data as any[];
    },
  });

  const linkedQ = useQuery({
    queryKey: ['community-linked', id],
    enabled: !!c,
    queryFn: async () => {
      const [ev, co, jb, rq] = await Promise.all([
        supabase.from('events').select('id,title,start_date,location').eq('community_id', id).order('start_date').limit(20),
        supabase.from('courses').select('id,title,level,skills').eq('community_id', id).limit(20),
        supabase.from('job_postings').select('id,title,location,requirements').eq('community_id', id).limit(20),
        supabase.from('talent_requests').select('id,title,city,deadline').eq('community_id', id).limit(20),
      ]);
      return { events: ev.data ?? [], courses: co.data ?? [], jobs: jb.data ?? [], requests: (rq.data ?? []) as any[] };
    },
  });

  const myEventsQ = useQuery({
    queryKey: ['my-events-for-link', userId],
    enabled: !!userId,
    queryFn: async () => (await supabase.from('events').select('id,title').eq('organizer_id', userId || '').order('start_date', { ascending: false }).limit(20)).data ?? [],
  });

  const refresh = () => ['community', 'community-members', 'community-posts', 'community-memberships', 'communities'].forEach(k => qc.invalidateQueries({ queryKey: [k] }));

  const joinM = useMutation({
    mutationFn: async () => { const { error } = await supabase.from('community_members').insert({ community_id: id, user_id: userId || '' }); if (error) throw error; },
    onSuccess: () => { toast.success(t2('joinedNext')); refresh(); }, onError: () => toast.error(tr('error')),
  });
  const leaveM = useMutation({
    mutationFn: async () => { const { error } = await supabase.from('community_members').delete().eq('community_id', id).eq('user_id', userId || ''); if (error) throw error; },
    onSuccess: () => { toast.success(tr('left')); refresh(); }, onError: () => toast.error(tr('error')),
  });
  const publishM = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from('posts').insert({ user_id: resolveContentOwner(userId || '', identity, myRole === 'admin'), publication_identity: identity.identity, content: draft.trim(), community_id: id, event_id: linkEvent === NONE ? null : linkEvent });
      if (error) throw error;
      if (linkEvent !== NONE) await supabase.from('events').update({ community_id: id }).eq('id', linkEvent).eq('organizer_id', userId || '');
    },
    onSuccess: () => { setDraft(''); setLinkEvent(NONE); toast.success(t2('published'), { description: t2('nextStep') }); refresh(); qc.invalidateQueries({ queryKey: ['community-linked'] }); },
    onError: () => toast.error(tr('error')),
  });
  const roleM = useMutation({
    mutationFn: async ({ memberId, role }: { memberId: string; role: string }) => { const { error } = await supabase.from('community_members').update({ role }).eq('id', memberId); if (error) throw error; },
    onSuccess: refresh, onError: () => toast.error(tr('error')),
  });
  const removeM = useMutation({
    mutationFn: async (memberId: string) => { const { error } = await supabase.from('community_members').delete().eq('id', memberId); if (error) throw error; },
    onSuccess: refresh, onError: () => toast.error(tr('error')),
  });
  const saveM = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from('communities').update({
        name: edit.name.trim(), image_url: edit.image_url || null, description: edit.description || null, rules: edit.rules || null, language: edit.language || null, country: edit.country || null,
        topics: edit.topics.split(',').map(s => s.trim()).filter(Boolean).slice(0, 10),
      }).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => { setEditOpen(false); refresh(); }, onError: () => toast.error(tr('error')),
  });

  if (communityQ.isLoading) return <div className="min-h-screen"><Navbar /><div className="flex justify-center pt-32"><div className="animate-spin h-6 w-6 border-2 border-primary border-t-transparent rounded-full" /></div></div>;
  if (!c) return (
    <div className="min-h-screen"><Navbar />
      <div className="max-w-xl mx-auto pt-32 text-center px-4">
        <p className="text-muted-foreground mb-4">{t2('notFound')}</p>
        <Button asChild variant="outline"><Link to="/communities"><ArrowLeft className="h-4 w-4 mr-1" />{t2('back')}</Link></Button>
      </div>
    </div>
  );

  const linked = linkedQ.data;
  const LinkedList = ({ items, icon, to, sub }: { items: any[]; icon: React.ReactNode; to: (x: any) => string; sub: (x: any) => string }) =>
    items.length === 0 ? <p className="text-sm text-muted-foreground">{t2('noLinked')}</p> : (
      <ul className="space-y-2">{items.map(x => (
        <li key={x.id}><Link to={to(x)} className="flex items-center gap-3 rounded-md border border-border p-3 hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          {icon}<span className="min-w-0"><span className="block font-medium truncate">{x.title}</span><span className="block text-xs text-muted-foreground">{sub(x)}</span></span>
        </Link></li>))}</ul>
    );

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <div className="max-w-5xl mx-auto px-4 pt-20 pb-24">
        <Link to="/communities" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-4"><ArrowLeft className="h-4 w-4" />{t2('back')}</Link>

        <Card className="mb-6 overflow-hidden">
          <div className="h-24 bg-gradient-to-r from-primary/80 to-primary/40" />
          <CardContent className="p-4 sm:p-6 -mt-10">
            <div className="flex flex-wrap items-end gap-4">
              <Avatar className="h-20 w-20 border-4 border-card"><AvatarImage src={c.image_url ?? undefined} alt="" /><AvatarFallback className="text-xl">{c.name.slice(0, 2).toUpperCase()}</AvatarFallback></Avatar>
              <div className="flex-1 min-w-0">
                <h1 className="text-2xl font-bold flex items-center gap-2">{c.name}{c.is_private && <Lock className="h-4 w-4" aria-label={tr('private')} />}</h1>
                <p className="text-sm text-muted-foreground flex items-center gap-1"><Users className="h-4 w-4" aria-hidden />{c.members_count ?? 0} {tr('members')}{c.language ? ` · ${c.language}` : ''}{c.country ? ` · ${c.country}` : ''}</p>
              </div>
              <div className="flex gap-2">
                {myRole === 'admin' && <Button variant="outline" onClick={() => { setEdit({ name: c.name, image_url: c.image_url ?? '', description: c.description ?? '', rules: c.rules ?? '', topics: (c.topics ?? []).join(', '), language: c.language ?? '', country: c.country ?? '' }); setEditOpen(true); }}><Settings className="h-4 w-4 mr-1" />{t2('edit')}</Button>}
                {!userId ? <Button asChild><Link to="/auth">{tr('join')}</Link></Button>
                  : isCreator ? null
                  : isMember ? <Button variant="outline" disabled={leaveM.isPending} onClick={() => leaveM.mutate()}>{tr('leave')}</Button>
                  : <Button disabled={joinM.isPending} onClick={() => setConfirm({ kind: 'join' })}>{tr('join')}</Button>}
              </div>
            </div>
            {c.topics?.length > 0 && <div className="flex flex-wrap gap-1 mt-4">{c.topics.map((tp: string) => <Badge key={tp} variant="secondary">#{tp}</Badge>)}</div>}
          </CardContent>
        </Card>

        <Tabs defaultValue="posts">
          <TabsList className="mb-4 flex-wrap h-auto">
            <TabsTrigger value="posts">{t2('posts')}</TabsTrigger>
            <TabsTrigger value="linked">{t2('linked')}</TabsTrigger>
            <TabsTrigger value="members">{t2('membersTab')}</TabsTrigger>
            <TabsTrigger value="about">{t2('about')}</TabsTrigger>
          </TabsList>

          <TabsContent value="posts" className="space-y-4">
            {canPublish ? (
              <Card><CardContent className="p-4 space-y-3">
                <ContentIdentitySelector value={identity} onChange={setIdentity} />
                <Label htmlFor="cp" className="sr-only">{t2('writePost')}</Label>
                <Textarea id="cp" maxLength={2000} placeholder={t2('writePost')} value={draft} onChange={e => setDraft(e.target.value)} />
                <div className="flex flex-wrap items-center gap-2 justify-between">
                  {(myEventsQ.data?.length ?? 0) > 0 ? (
                    <Select value={linkEvent} onValueChange={setLinkEvent}>
                      <SelectTrigger className="w-56" aria-label={t2('event')}><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value={NONE}>— {t2('event')} —</SelectItem>
                        {(myEventsQ.data ?? []).map(e => <SelectItem key={e.id} value={e.id}>{e.title}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  ) : <span />}
                  <Button disabled={draft.trim().length < 2 || publishM.isPending} onClick={() => setConfirm({ kind: 'publish' })}>{t2('publish')}</Button>
                </div>
              </CardContent></Card>
            ) : <p className="text-sm text-muted-foreground rounded-md border border-dashed border-border p-4">{t2('joinToPost')}</p>}
            {postsQ.isError ? <p className="text-destructive">{tr('error')}</p>
              : (postsQ.data?.length ?? 0) === 0 ? <p className="text-center text-muted-foreground py-8">{t2('noPosts')}</p>
              : (postsQ.data ?? []).map(p => (
                <PostCard key={p.id} onUpdate={() => qc.invalidateQueries({ queryKey: ['community-posts', id] })} post={{
                  id: p.id, publication_identity: p.publication_identity, author: { name: p.profiles?.name ?? '—', avatar: p.profiles?.avatar_url || '/placeholder.svg', id: p.user_id, user_type: p.profiles?.user_type },
                  content: p.content, timestamp: p.created_at, likes: p.likes_count ?? 0, comments: p.comments_count ?? 0, shares: 0, media_urls: p.media_urls, user_id: p.user_id,
                }} />
              ))}
          </TabsContent>

          <TabsContent value="linked" className="grid gap-6 md:grid-cols-2">
            <section><h2 className="font-semibold mb-2 flex items-center gap-2"><Calendar className="h-4 w-4" aria-hidden />{t2('eventsTab')}</h2>
              <LinkedList items={linked?.events ?? []} icon={<Calendar className="h-5 w-5 text-primary" />} to={x => `/events?event=${x.id}`} sub={x => `${new Date(x.start_date).toLocaleDateString()}${x.location ? ' · ' + x.location : ''}`} /></section>
            <section><h2 className="font-semibold mb-2 flex items-center gap-2"><GraduationCap className="h-4 w-4" aria-hidden />{t2('courses')}</h2>
              <LinkedList items={linked?.courses ?? []} icon={<GraduationCap className="h-5 w-5 text-primary" />} to={x => `/learning?course=${x.id}`} sub={x => [x.level, ...(x.skills ?? [])].filter(Boolean).join(' · ')} /></section>
            <section><h2 className="font-semibold mb-2 flex items-center gap-2"><Briefcase className="h-4 w-4" aria-hidden />{t2('opportunities')}</h2>
              <LinkedList items={linked?.jobs ?? []} icon={<Briefcase className="h-5 w-5 text-primary" />} to={x => `/work?job=${x.id}`} sub={x => [x.location, ...(x.requirements ?? []).slice(0, 3)].filter(Boolean).join(' · ')} /></section>
            <section><h2 className="font-semibold mb-2 flex items-center gap-2"><Megaphone className="h-4 w-4" aria-hidden />{t2('request')}</h2>
              <LinkedList items={linked?.requests ?? []} icon={<Megaphone className="h-5 w-5 text-primary" />} to={x => `/talent-marketplace?request=${x.id}`} sub={x => [x.city, x.deadline && new Date(x.deadline).toLocaleDateString()].filter(Boolean).join(' · ')} /></section>
          </TabsContent>

          <TabsContent value="members">
            {!userId || !canPublish ? <p className="text-sm text-muted-foreground">{t2('joinToPost')}</p> : (
              <ul className="divide-y divide-border rounded-md border border-border">
                {(membersQ.data ?? []).map(m => {
                  const role = m.user_id === c.creator_id ? 'admin' : m.role ?? 'member';
                  const manageable = canManage && m.user_id !== userId && m.user_id !== c.creator_id && !(myRole === 'moderator' && role === 'admin');
                  return (
                    <li key={m.id} className="flex items-center gap-3 p-3">
                      <Avatar className="h-9 w-9"><AvatarImage src={m.profile?.avatar_url ?? undefined} alt="" /><AvatarFallback>{(m.profile?.name ?? '?').slice(0, 1)}</AvatarFallback></Avatar>
                      <Link to={`/talent/${m.user_id}`} className="flex-1 min-w-0 font-medium truncate hover:underline">{m.profile?.name ?? '—'}</Link>
                      <Badge variant={role === 'member' ? 'outline' : 'default'}>{t2(`role_${role}`)}</Badge>
                      {manageable && <>
                        <Button size="sm" variant="ghost" onClick={() => roleM.mutate({ memberId: m.id, role: role === 'moderator' ? 'member' : 'moderator' })}>{role === 'moderator' ? t2('makeMember') : t2('makeModerator')}</Button>
                        <Button size="sm" variant="ghost" className="text-destructive" onClick={() => setConfirm({ kind: 'remove', memberId: m.id })}>{t2('remove')}</Button>
                      </>}
                    </li>
                  );
                })}
              </ul>
            )}
          </TabsContent>

          <TabsContent value="about" className="space-y-4">
            <section><h2 className="font-semibold mb-1">{tr('description')}</h2><p className="text-sm whitespace-pre-wrap">{c.description || '—'}</p></section>
            <section><h2 className="font-semibold mb-1">{t2('rules')}</h2><p className="text-sm whitespace-pre-wrap">{c.rules || t2('noRules')}</p></section>
          </TabsContent>
        </Tabs>
      </div>

      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{t2('edit')}</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div><Label htmlFor="e-name">{tr('name')}</Label><Input id="e-name" value={edit.name} maxLength={120} onChange={e => setEdit(s => ({ ...s, name: e.target.value }))} /></div>
            <div><Label htmlFor="e-image">Image URL</Label><Input id="e-image" value={edit.image_url} onChange={e => setEdit(s => ({ ...s, image_url: e.target.value }))} /></div>
            <div><Label htmlFor="e-d">{tr('description')}</Label><Textarea id="e-d" maxLength={1000} value={edit.description} onChange={e => setEdit(s => ({ ...s, description: e.target.value }))} /></div>
            <div><Label htmlFor="e-r">{t2('rules')}</Label><Textarea id="e-r" maxLength={2000} value={edit.rules} onChange={e => setEdit(s => ({ ...s, rules: e.target.value }))} /></div>
            <div><Label htmlFor="e-t">{t2('topics')}</Label><Input id="e-t" placeholder={t2('topicsHint')} value={edit.topics} onChange={e => setEdit(s => ({ ...s, topics: e.target.value }))} /></div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label htmlFor="e-l">{t2('language')}</Label><Input id="e-l" maxLength={30} value={edit.language} onChange={e => setEdit(s => ({ ...s, language: e.target.value }))} /></div>
              <div><Label htmlFor="e-c">{t2('country')}</Label><Input id="e-c" maxLength={60} value={edit.country} onChange={e => setEdit(s => ({ ...s, country: e.target.value }))} /></div>
            </div>
          </div>
          <DialogFooter><Button variant="outline" onClick={() => setEditOpen(false)}>{tr('cancel')}</Button><Button disabled={saveM.isPending} onClick={() => saveM.mutate()}>{t2('save')}</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!confirm} onOpenChange={o => !o && setConfirm(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{c.name}</AlertDialogTitle>
            <AlertDialogDescription>{confirm?.kind === 'publish' ? t2('confirmPublish') : confirm?.kind === 'remove' ? t2('confirmRemove') : tr('confirmJoin')}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{tr('cancel')}</AlertDialogCancel>
            <AlertDialogAction onClick={() => {
              if (confirm?.kind === 'publish') publishM.mutate();
              else if (confirm?.kind === 'join') joinM.mutate();
              else if (confirm?.kind === 'remove') removeM.mutate(confirm.memberId);
              setConfirm(null);
            }}>{tr('confirm')}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};
export default CommunityDetail;
