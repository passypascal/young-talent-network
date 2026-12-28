import {resolveMedia,effectiveMediaType} from '@/lib/mediaLibrary';
import AdBanner from '@/components/AdBanner';
import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import Navbar from '@/components/Navbar';
import { supabase } from '@/integrations/supabase/client';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Compass, Search, Sparkles } from 'lucide-react';
import SaveButton from '@/components/SaveButton';
import { useSavedItems, SavedType } from '@/hooks/useSavedItems';
import { useConnectedT3 } from '@/i18n/connected3';
import { rankItems, DiscoverItem, MyProfile } from '@/lib/discoverRanking';

const TABS = ['talents', 'news', 'events', 'courses', 'opportunities', 'media', 'saved'] as const;
type Tab = typeof TABS[number];

const Discover: React.FC = () => {
  const tr = useConnectedT3();
  const [params, setParams] = useSearchParams();
  const tab = (TABS.includes(params.get('tab') as Tab) ? params.get('tab') : 'talents') as Tab;
  const q = params.get('q') || '';
  const sort = params.get('sort') || 'relevant';
  const [search, setSearch] = useState(q);
  const [userId, setUserId] = useState<string | null>(null);
  const saved = useSavedItems();
  const setParam = (k: string, v: string) => setParams(prev => { const n = new URLSearchParams(prev); v ? n.set(k, v) : n.delete(k); return n; }, { replace: true });

  useEffect(() => { supabase.auth.getSession().then(({ data }) => setUserId(data.session?.user.id ?? null)); }, []);
  useEffect(() => { const h = setTimeout(() => { if (search !== q) setParam('q', search); }, 350); return () => clearTimeout(h); }, [search]); // eslint-disable-line

  const meQ = useQuery({
    queryKey: ['discover-me', userId], enabled: !!userId,
    queryFn: async () => (await supabase.from('profiles').select('id,city,country,sport_type,languages,professional_title').eq('id', userId!).maybeSingle()).data as MyProfile | null,
  });

  const dataQ = useQuery({
    queryKey: ['discover', tab, userId],
    enabled: tab !== 'saved',
    queryFn: async (): Promise<DiscoverItem[]> => {
      if (tab === 'talents') {
        let r = supabase.from('profiles').select('id,name,avatar_url,city,country,sport_type,professional_title,languages,created_at').limit(60);
        if (userId) r = r.neq('id', userId);
        const { data, error } = await r; if (error) throw error;
        return (data ?? []).map(p => ({ type: 'talent' as SavedType, id: p.id, title: p.name, sub: [p.professional_title || p.sport_type, p.city, p.country].filter(Boolean).join(' · '), image: p.avatar_url, link: `/talent/${p.id}`, date: p.created_at, country: p.country, city: p.city, field: p.sport_type, languages: p.languages }));
      }
      if (tab === 'news') {
        const { data, error } = await supabase.from('posts').select('id,content,created_at,user_id, profiles!posts_user_id_fkey(name,avatar_url,country,sport_type)').is('community_id', null).order('created_at', { ascending: false }).limit(60);
        if (error) throw error;
        const perAuthor: Record<string, number> = {};
        return (data ?? []).filter((p: any) => (perAuthor[p.user_id] = (perAuthor[p.user_id] ?? 0) + 1) <= 2).map((p: any) => ({ type: 'post' as SavedType, id: p.id, title: p.content.slice(0, 140), sub: p.profiles?.name ?? '', image: p.profiles?.avatar_url, link: `/feed?post=${p.id}`, date: p.created_at, country: p.profiles?.country, field: p.profiles?.sport_type }));
      }
      if (tab === 'events') {
        const { data, error } = await supabase.from('events').select('id,title,location,start_date,image_url,is_virtual,created_at').gte('start_date', new Date().toISOString()).order('start_date').limit(60);
        if (error) throw error;
        return (data ?? []).map(e => ({ type: 'event' as SavedType, id: e.id, title: e.title, sub: `${new Date(e.start_date).toLocaleDateString()}${e.location ? ' · ' + e.location : ''}`, image: e.image_url, link: `/events?event=${e.id}`, date: e.created_at, startsAt: e.start_date, location: e.location }));
      }
      if (tab === 'courses') {
        const { data, error } = await supabase.from('courses').select('id,title,category,level,skills,thumbnail_url,created_at').order('created_at', { ascending: false }).limit(60);
        if (error) throw error;
        return (data ?? []).map(c => ({ type: 'course' as SavedType, id: c.id, title: c.title, sub: [c.category, c.level].filter(Boolean).join(' · '), image: c.thumbnail_url, link: `/learning?course=${c.id}`, date: c.created_at, field: c.category, skills: c.skills }));
      }
      if (tab === 'opportunities') {
        const [jobs, reqs] = await Promise.all([
          supabase.from('job_postings').select('id,title,location,job_type,requirements,created_at').eq('status', 'open').order('created_at', { ascending: false }).limit(40),
          supabase.from('talent_requests').select('id,title,city,country,domain,request_type,created_at').eq('status', 'open').order('created_at', { ascending: false }).limit(40),
        ]);
        if (jobs.error && reqs.error) throw jobs.error;
        return [
          ...(jobs.data ?? []).map(j => ({ type: 'job' as SavedType, id: j.id, title: j.title, sub: [j.job_type, j.location].filter(Boolean).join(' · '), link: `/work?job=${j.id}`, date: j.created_at, location: j.location, skills: j.requirements })),
          ...(reqs.data ?? []).map(r => ({ type: 'request' as SavedType, id: r.id, title: r.title, sub: [r.request_type, r.domain, r.city, r.country].filter(Boolean).join(' · '), link: `/talent-marketplace?request=${r.id}`, date: r.created_at, country: r.country, city: r.city, field: r.domain })),
        ];
      }
      const { data, error } = await supabase.from('talent_media').select('id,title,url,media_type,category,created_at,storage_path,cover_path').in('media_type', ['photo', 'image', 'video', 'youtube']).order('created_at', { ascending: false }).limit(60);
      if (error) throw error;
      return (await Promise.all((data ?? []).map(resolveMedia))).map(m => ({ type: 'media' as SavedType, id: m.id, title: m.title || m.category || m.media_type, sub: m.media_type, image: effectiveMediaType(m)==='image' ? m.url : null, link: `/media/${m.id}`, date: m.created_at, field: m.category }));
    },
  });

  const items = useMemo(() => {
    const ranked = rankItems(dataQ.data ?? [], meQ.data ?? null, sort === 'relevant');
    const needle = q.toLowerCase();
    return needle ? ranked.filter(i => `${i.title} ${i.sub}`.toLowerCase().includes(needle)) : ranked;
  }, [dataQ.data, meQ.data, sort, q]);

  const savedList = saved.items.filter(i => !q || (i.title ?? '').toLowerCase().includes(q.toLowerCase()));

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <div className="max-w-6xl mx-auto px-4 pt-20 pb-24">
        <AdBanner placement="banner" className="mb-4" />
        <h1 className="text-2xl font-bold flex items-center gap-2"><Compass className="h-6 w-6" aria-hidden />{tr('discover')}</h1>
        <p className="text-muted-foreground mb-4">{tr('discoverSub')}</p>

        <div className="flex flex-wrap gap-2 mb-4">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" aria-hidden />
            <Input className="pl-9" placeholder={tr('search')} aria-label={tr('search')} value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          {tab !== 'saved' && (
            <Select value={sort} onValueChange={v => setParam('sort', v === 'relevant' ? '' : v)}>
              <SelectTrigger className="w-44" aria-label={tr('sortRelevant')}><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="relevant">{tr('sortRelevant')}</SelectItem><SelectItem value="new">{tr('sortNew')}</SelectItem></SelectContent>
            </Select>
          )}
        </div>

        <Tabs value={tab} onValueChange={v => setParam('tab', v === 'talents' ? '' : v)}>
          <TabsList className="mb-4 flex-wrap h-auto">{TABS.map(t => <TabsTrigger key={t} value={t}>{tr(t)}{t === 'saved' && saved.items.length ? ` (${saved.items.length})` : ''}</TabsTrigger>)}</TabsList>
        </Tabs>

        {tab === 'saved' ? (
          !saved.userId ? <p className="text-center text-muted-foreground py-12">{tr('signInToSave')}</p>
          : saved.isError ? <p className="text-center text-destructive py-12">{tr('error')}</p>
          : savedList.length === 0 ? <p className="text-center text-muted-foreground py-12">{tr('emptySaved')}</p>
          : <ul className="grid gap-3 sm:grid-cols-2">{savedList.map(s => (
              <li key={s.id}><Card><CardContent className="p-4 flex items-center gap-3">
                <Badge variant="secondary">{tr(({ post: 'news', talent: 'talents', event: 'events', course: 'courses', job: 'opportunities', request: 'opportunities', media: 'media' } as const)[s.item_type])}</Badge>
                <Link to={s.link ?? '/'} className="flex-1 min-w-0 font-medium truncate hover:underline">{s.title}</Link>
                <SaveButton type={s.item_type} id={s.item_id} title={s.title ?? ''} link={s.link ?? '/'} />
              </CardContent></Card></li>))}</ul>
        ) : dataQ.isLoading ? (
          <div className="flex justify-center py-12"><div className="animate-spin h-6 w-6 border-2 border-primary border-t-transparent rounded-full" /></div>
        ) : dataQ.isError ? (
          <div className="text-center py-12 space-y-3"><p className="text-destructive">{tr('error')}</p><Button variant="outline" onClick={() => dataQ.refetch()}>{tr('retry')}</Button></div>
        ) : items.length === 0 ? (
          <p className="text-center text-muted-foreground py-12">{q ? tr('noResults') : tr('empty')}</p>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {items.map(i => (
              <li key={`${i.type}-${i.id}`}>
                <Card className="h-full"><CardContent className="p-4 flex flex-col gap-2 h-full">
                  <div className="flex items-start gap-3">
                    <Avatar className="h-12 w-12 rounded-md"><AvatarImage src={i.image ?? undefined} alt="" className="object-cover" /><AvatarFallback className="rounded-md">{i.title.slice(0, 2).toUpperCase()}</AvatarFallback></Avatar>
                    <div className="flex-1 min-w-0">
                      <h2 className="font-semibold line-clamp-2"><Link to={i.link} className="hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded">{i.title}</Link></h2>
                      {i.sub && <p className="text-xs text-muted-foreground truncate">{i.sub}</p>}
                    </div>
                    <SaveButton type={i.type} id={i.id} title={i.title.slice(0, 120)} link={i.link} />
                  </div>
                  {i.reasons && i.reasons.length > 0 && (
                    <p className="mt-auto text-xs text-primary flex items-center gap-1"><Sparkles className="h-3 w-3" aria-hidden />{tr('why')} : {i.reasons.map(r => tr(r)).join(', ')}</p>
                  )}
                </CardContent></Card>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};
export default Discover;
