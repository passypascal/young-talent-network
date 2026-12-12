import { AdBanner } from '@/components/AdBanner';
import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import Navbar from '@/components/Navbar';
import { Users, Plus, Search, Lock, Share2 } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { useConnectedT } from '@/i18n/connected';
import ShareMenu from '@/components/share/ShareMenu';
import { Link } from 'react-router-dom';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { useConnectedT2 } from '@/i18n/connected2';
import DataState from '@/components/DataState';

interface Community { id: string; name: string; description: string | null; image_url: string | null; is_private: boolean | null; members_count: number | null; creator_id: string; topics: string[] | null; language: string | null; country: string | null; last_activity_at: string; }

const Communities: React.FC = () => {
  const tr = useConnectedT();
  const qc = useQueryClient();
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') || 'discover';
  const q = params.get('q') || '';
  const topic = params.get('topic') || '';
  const lang = params.get('lang') || '';
  const country = params.get('country') || '';
  const sort = params.get('sort') || 'recent';
  const t2 = useConnectedT2();
  const ANY = '__any';
  const [userId, setUserId] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState({ name: '', description: '', is_private: false });
  const [confirm, setConfirm] = useState<{ kind: 'create' | 'join'; community?: Community } | null>(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setUserId(data.session?.user.id ?? null);
      setAuthLoading(false);
    }).catch(() => setAuthLoading(false));
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUserId(session?.user.id ?? null);
      setAuthLoading(false);
    });
    return () => subscription.unsubscribe();
  }, []);

  const setParam = (k: string, v: string) => setParams(prev => { const n = new URLSearchParams(prev); v ? n.set(k, v) : n.delete(k); return n; }, { replace: true });

  const membershipQ = useQuery({
    queryKey: ['community-memberships', userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase.from('community_members').select('community_id').eq('user_id', userId!);
      if (error) throw error;
      return new Set((data ?? []).map(r => r.community_id));
    },
  });
  const joinedIds = membershipQ.data ?? new Set<string>();
  const joinedKey = Array.from(joinedIds).sort().join(',');

  const communitiesQ = useQuery({
    queryKey: ['communities', q, sort, topic, lang, country, tab, userId, joinedKey],
    enabled: tab === 'discover' || (!authLoading && (!userId || membershipQ.isSuccess)),
    queryFn: async () => {
      let req = supabase.from('communities').select('id,name,description,image_url,is_private,members_count,creator_id,topics,language,country,last_activity_at');
      if (q) req = req.ilike('name', `%${q.replace(/[%(),]/g, ' ')}%`);
      if (topic) req = req.contains('topics', [topic]);
      if (lang) req = req.eq('language', lang);
      if (country) req = req.eq('country', country);
      if (tab === 'mine') {
        if (!userId) return [];
        const ids = Array.from(joinedIds);
        req = ids.length ? req.or(`creator_id.eq.${userId},id.in.(${ids.join(',')})`) : req.eq('creator_id', userId);
      }
      const { data, error } = await req.order(sort === 'members' ? 'members_count' : 'last_activity_at', { ascending: false }).limit(60);
      if (error) throw error;
      return (data ?? []) as Community[];
    },
  });

  const invalidate = () => { qc.invalidateQueries({ queryKey: ['communities'] }); qc.invalidateQueries({ queryKey: ['community-memberships'] }); };

  const joinM = useMutation({
    mutationFn: async (c: Community) => {
      const { error } = await supabase.from('community_members').insert({ community_id: c.id, user_id: userId! });
      if (error) throw error;
    },
    onSuccess: () => { toast.success(tr('joined')); invalidate(); },
    onError: () => toast.error(tr('error')),
  });
  const leaveM = useMutation({
    mutationFn: async (c: Community) => {
      const { error } = await supabase.from('community_members').delete().eq('community_id', c.id).eq('user_id', userId!);
      if (error) throw error;
    },
    onSuccess: () => { toast.success(tr('left')); invalidate(); },
    onError: () => toast.error(tr('error')),
  });
  const createM = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.from('communities').insert({ name: form.name.trim(), description: form.description.trim() || null, is_private: form.is_private, creator_id: userId! }).select('id').single();
      if (error) throw error;
      const { error: membershipError } = await supabase.from('community_members').insert({ community_id: data.id, user_id: userId!, role: 'admin' });
      if (membershipError) throw membershipError;
    },
    onSuccess: () => { toast.success(tr('created')); setCreateOpen(false); setForm({ name: '', description: '', is_private: false }); invalidate(); },
    onError: () => toast.error(tr('error')),
  });

  const requireAuth = () => { if (!userId) { window.location.assign('/auth'); return false; } return true; };

  const raw = communitiesQ.data ?? [];
  const topicsAll = Array.from(new Set(raw.flatMap(c => c.topics ?? []))).sort();
  const langsAll = Array.from(new Set(raw.map(c => c.language).filter(Boolean))) as string[];
  const countriesAll = Array.from(new Set(raw.map(c => c.country).filter(Boolean))) as string[];
  const all = raw;
  const mine = tab === 'mine' ? raw : raw.filter(c => joinedIds.has(c.id) || c.creator_id === userId);
  const personalLoading = tab === 'mine' && (authLoading || (!!userId && membershipQ.isLoading));
  const personalError = tab === 'mine' && membershipQ.isError;

  const renderGrid = (list: Community[], empty: string) => (
    <DataState
      loading={communitiesQ.isLoading || personalLoading}
      error={personalError || communitiesQ.isError ? tr('error') : null}
      onRetry={() => {
        if (personalError) void membershipQ.refetch();
        void communitiesQ.refetch();
      }}
      empty={!communitiesQ.isLoading && !personalLoading && !communitiesQ.isError && !personalError && list.length === 0}
      emptyTitle={empty}
      emptyDescription={t2('emptyStart')}
      action={<Button variant="outline" onClick={() => requireAuth() && setCreateOpen(true)}><Plus className="h-4 w-4 mr-1" />{tr('create')}</Button>}
    >
      {!communitiesQ.isLoading && !personalLoading && !communitiesQ.isError && !personalError && list.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {list.map(c => {
            const joined = joinedIds.has(c.id);
            return (
              <Card key={c.id} className="overflow-hidden">
                <CardContent className="p-4 flex flex-col gap-3 h-full">
                  <div className="flex items-center gap-3">
                    <Avatar className="h-12 w-12"><AvatarImage src={c.image_url ?? undefined} alt="" /><AvatarFallback>{c.name.slice(0, 2).toUpperCase()}</AvatarFallback></Avatar>
                    <div className="min-w-0">
                      <h3 className="font-semibold truncate flex items-center gap-1"><Link to={`/communities/${c.id}`} className="hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded">{c.name}</Link>{c.is_private && <Lock className="h-3 w-3" aria-label={tr('private')} />}</h3>
                      <p className="text-xs text-muted-foreground">{c.members_count ?? 0} {tr('members')}</p>
                    </div>
                  </div>
                  {c.description && <p className="text-sm text-muted-foreground line-clamp-3">{c.description}</p>}
                  {(c.topics?.length ?? 0) > 0 && <div className="flex flex-wrap gap-1">{c.topics!.slice(0, 4).map(tp => <Badge key={tp} variant="secondary">#{tp}</Badge>)}</div>}
                  <div className="mt-auto flex gap-2">
                    <Button asChild variant="secondary" size="sm"><Link to={`/communities/${c.id}`}>{t2('viewCommunity')}</Link></Button>
                    {c.creator_id === userId ? null : joined
                      ? <Button variant="outline" size="sm" className="flex-1" disabled={leaveM.isPending || membershipQ.isLoading} onClick={() => leaveM.mutate(c)}>{tr('leave')}</Button>
                      : <Button size="sm" className="flex-1" disabled={joinM.isPending || membershipQ.isLoading} onClick={() => requireAuth() && setConfirm({ kind: 'join', community: c })}>{tr('join')}</Button>}
                    <ShareMenu url={`${window.location.origin}/communities?q=${encodeURIComponent(c.name)}`} title={c.name}><Button variant="ghost" size="sm" aria-label={t2('share')}><Share2 className="h-4 w-4" /></Button></ShareMenu>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </DataState>
  );

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <AdBanner placement="banner" className="mx-4 my-3" />
      <div className="max-w-6xl mx-auto px-4 pt-20 pb-24">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <h1 className="text-2xl font-bold flex items-center gap-2"><Users className="h-6 w-6" aria-hidden />{tr('communities')}</h1>
          <Button onClick={() => requireAuth() && setCreateOpen(true)}><Plus className="h-4 w-4 mr-1" />{tr('create')}</Button>
        </div>
        <div className="relative mb-4">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" aria-hidden />
          <Input className="pl-9" placeholder={tr('search')} aria-label={tr('search')} defaultValue={q} onChange={e => setParam('q', e.target.value)} />
        </div>
        <div className="flex flex-wrap gap-2 mb-4">
          {[{ k: 'topic', v: topic, all: topicsAll, any: t2('anyTopic') }, { k: 'lang', v: lang, all: langsAll, any: t2('anyLanguage') }, { k: 'country', v: country, all: countriesAll, any: t2('anyCountry') }].map(f => (
            <Select key={f.k} value={f.v || ANY} onValueChange={v => setParam(f.k, v === ANY ? '' : v)}>
              <SelectTrigger className="w-44" aria-label={f.any}><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value={ANY}>{f.any}</SelectItem>{f.all.map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent>
            </Select>
          ))}
          <Select value={sort} onValueChange={v => setParam('sort', v === 'recent' ? '' : v)}>
            <SelectTrigger className="w-44" aria-label={t2('sortRecent')}><SelectValue /></SelectTrigger>
            <SelectContent><SelectItem value="recent">{t2('sortRecent')}</SelectItem><SelectItem value="members">{t2('sortMembers')}</SelectItem></SelectContent>
          </Select>
        </div>
        <Tabs value={tab} onValueChange={v => setParam('tab', v)}>
          <TabsList className="mb-4">
            <TabsTrigger value="discover">{tr('discover')}</TabsTrigger>
            <TabsTrigger value="mine">{tr('myCommunities')}</TabsTrigger>
          </TabsList>
          <TabsContent value="discover">{renderGrid(all, tr('noCommunities'))}</TabsContent>
          <TabsContent value="mine">{renderGrid(mine, tr('noJoined'))}</TabsContent>
        </Tabs>
      </div>

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{tr('create')}</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div><Label htmlFor="c-name">{tr('name')}</Label><Input id="c-name" maxLength={80} value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} /></div>
            <div><Label htmlFor="c-desc">{tr('description')}</Label><Textarea id="c-desc" maxLength={500} value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} /></div>
            <div className="flex items-center gap-2"><Switch id="c-priv" checked={form.is_private} onCheckedChange={v => setForm(f => ({ ...f, is_private: v }))} /><Label htmlFor="c-priv">{tr('private')}</Label></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateOpen(false)}>{tr('cancel')}</Button>
            <Button disabled={form.name.trim().length < 3} onClick={() => setConfirm({ kind: 'create' })}>{tr('create')}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!confirm} onOpenChange={o => !o && setConfirm(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{confirm?.kind === 'create' ? form.name : confirm?.community?.name}</AlertDialogTitle>
            <AlertDialogDescription>{confirm?.kind === 'create' ? tr('confirmCreate') : tr('confirmJoin')}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{tr('cancel')}</AlertDialogCancel>
            <AlertDialogAction onClick={() => { confirm?.kind === 'create' ? createM.mutate() : confirm?.community && joinM.mutate(confirm.community); setConfirm(null); }}>{tr('confirm')}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default Communities;
