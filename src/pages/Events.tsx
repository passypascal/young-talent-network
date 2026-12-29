import {MediaReferenceList} from '@/components/media/MediaServiceLinks';
import { AdBanner } from '@/components/AdBanner';
import ContentIdentitySelector from '@/components/admin/ContentIdentitySelector';
import { ContentIdentity, resolveContentOwner } from '@/lib/contentIdentity';
import { useStaffPermissions } from '@/hooks/useStaffPermissions';
import { useConnectedT } from '@/i18n/connected';
import React, { useState, useEffect, useRef } from 'react';
import { Calendar, MapPin, Clock, Users, Filter, Search, Plus, ChevronDown, Map, Eye } from 'lucide-react';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { supabase } from '@/integrations/supabase/client';
import { countries } from '@/data/countries';
import { sportCategories } from '@/data/sportCategories';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { useLanguage } from '@/i18n/LanguageContext';
import CategorySearchFilter from '@/components/categories/CategorySearchFilter';
import { useYatCategories } from '@/hooks/useYatCategories';
import { LocationPicker, LocationValue } from '@/components/location/LocationPicker';
import DataState from '@/components/DataState';

const thematicCategories = [
  { name: 'Спорт / Sport', subcategories: sportCategories.map(s => s.name) },
  { name: 'IT', subcategories: ['Web', 'Mobile', 'AI', 'DevOps', 'Cybersecurity'] },
  { name: 'Киберспорт / Esports', subcategories: ['Valorant', 'Fortnite', 'LoL', 'CS2', 'Dota 2'] },
  { name: 'Наука / Science', subcategories: ['Физика', 'Химия', 'Биология', 'Математика'] },
  { name: 'Мода / Fashion', subcategories: [] },
  { name: 'Медицина / Medicine', subcategories: [] },
  { name: 'Музыка / Music', subcategories: ['Поп', 'Рок', 'Джаз', 'Классика', 'Электронная'] },
  { name: 'Танцы / Dance', subcategories: ['Бальные', 'Хип-хоп', 'Контемпорари', 'Брейк'] },
  { name: 'Хобби / Hobbies', subcategories: [] },
  { name: 'Кулинария / Cooking', subcategories: [] },
  { name: 'Искусство / Art', subcategories: ['Живопись', 'Скульптура', 'Фотография', 'Графика'] },
  { name: 'Финансы / Finance', subcategories: [] },
];

interface EventItem {
  publication_identity?: string;
  id: string;
  title: string;
  description: string | null;
  location: string | null;
  start_date: string;
  end_date: string;
  image_url: string | null;
  attendees_count: number | null;
  capacity: number | null;
  is_virtual: boolean | null;
  organizer_id: string;
  media_ids?: string[];
  latitude: number | null;
  longitude: number | null;
}

const Events: React.FC = () => {
  const navigate = useNavigate();
  const tr = useConnectedT();
  const { isAdmin } = useStaffPermissions();
  const [identity, setIdentity] = useState<ContentIdentity>({ identity: 'personal', ownerId: null });
  const { t, language } = useLanguage();
  const { categories } = useYatCategories();
  const [searchParams, setSearchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState('upcoming');
  const [showFilters, setShowFilters] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [regionFilter, setRegionFilter] = useState('all');
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [subcategoryId, setSubcategoryId] = useState<string | null>(null);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [revision, setRevision] = useState(0);
  const [createOpen, setCreateOpen] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  const [newTitle, setNewTitle] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [newLocation, setNewLocation] = useState<LocationValue | null>(null);
  const [newStartDate, setNewStartDate] = useState('');
  const [newEndDate, setNewEndDate] = useState('');
  const [newCapacity, setNewCapacity] = useState('');
  const [newIsVirtual, setNewIsVirtual] = useState(false);
  const [newCategoryId, setNewCategoryId] = useState<string | null>(null);
  const [newImageUrl, setNewImageUrl] = useState('');
  const [newPrice, setNewPrice] = useState('');
  const [sourceUrl, setSourceUrl] = useState('');
  const [extracting, setExtracting] = useState(false);

  useEffect(() => { if (searchParams.get('compose') === '1') { const draft = sessionStorage.getItem('yat-companion-event'); if (draft) { setNewDescription(draft); setCreateOpen(true); sessionStorage.removeItem('yat-companion-event'); } } }, [searchParams]);

  const toLocalInput = (iso: string | null) => {
    if (!iso) return '';
    const d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  };

  const handleExtractFromUrl = async () => {
    let raw = sourceUrl.trim();
    if (!raw) { toast.error(t('events.urlRequired')); return; }
    if (!/^https?:\/\//i.test(raw)) raw = 'https://' + raw;
    try {
      const u = new URL(raw);
      if (!/^https?:$/.test(u.protocol) || !u.hostname.includes('.')) throw new Error();
      raw = u.toString();
    } catch {
      toast.error(t('events.invalidUrl'));
      return;
    }
    setSourceUrl(raw);
    setExtracting(true);
    try {
      const { data, error } = await supabase.functions.invoke('scrape-event', { body: { url: raw } });
      if (error) throw error;
      if (data?.error) { toast.error(data.error); return; }
      if (data.title) setNewTitle(data.title);
      if (data.description) setNewDescription(data.description);
      if (data.image) setNewImageUrl(data.image);
      if (data.start_date) setNewStartDate(toLocalInput(data.start_date));
      if (data.end_date) setNewEndDate(toLocalInput(data.end_date));
      if (data.location) setNewLocation({ address: data.location, latitude: null as any, longitude: null as any } as any);
      if (data.price) setNewPrice(data.currency ? `${data.price} ${data.currency}` : String(data.price));
      if (data.is_virtual) setNewIsVirtual(true);
      toast.success(t('events.extracted'));
    } catch (e: any) {
      toast.error(t('events.extractionFailed'));
    } finally {
      setExtracting(false);
    }
  };

  // Sync from ?category=slug on mount/categories load
  useEffect(() => {
    const slug = searchParams.get('category');
    if (slug && categories.length > 0) {
      const found = categories.find((c) => c.slug === slug);
      if (found && found.id !== categoryId) setCategoryId(found.id);
    }
    if (!slug && categoryId) setCategoryId(null);
  }, [searchParams, categories]);

  // Sync category state -> URL
  useEffect(() => {
    const slug = categoryId ? categories.find((c) => c.id === categoryId)?.slug : null;
    const next = new URLSearchParams(searchParams);
    if (slug) next.set('category', slug); else next.delete('category');
    if (next.toString() !== searchParams.toString()) setSearchParams(next, { replace: true });
  }, [categoryId, categories]);

  useEffect(() => {
    supabase.auth.getUser().then(({ data, error: authError }) => {
      if (authError) console.error('Unable to read session', authError);
      setUserId(data.user?.id || null);
      setAuthLoading(false);
    }).catch(() => setAuthLoading(false));
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUserId(session?.user.id ?? null);
      setAuthLoading(false);
    });
    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    let active = true;
    const loadEvents = async () => {
      setLoading(true);
      setError(null);
      try {
        const now = new Date().toISOString();
        let query = supabase.from('events').select('*');

        if (activeTab === 'upcoming') query = query.gte('end_date', now).order('start_date', { ascending: true });
        else if (activeTab === 'past') query = query.lt('end_date', now).order('start_date', { ascending: false });
        else if (activeTab === 'popular') query = query.gte('end_date', now).order('attendees_count', { ascending: false }).order('start_date', { ascending: true });
        else if (activeTab === 'my') {
          if (!userId) {
            if (active) setEvents([]);
            return;
          }
          query = query.eq('organizer_id', userId).order('start_date', { ascending: false });
        }

        const search = searchQuery.trim().replace(/[%(),]/g, ' ');
        if (search) query = query.or(`title.ilike.%${search}%,description.ilike.%${search}%,location.ilike.%${search}%`);
        if (regionFilter && regionFilter !== 'all') query = query.ilike('location', `%${regionFilter.replace(/[%(),]/g, ' ')}%`);
        if (categoryId) query = query.eq('category_id', categoryId);
        if (subcategoryId) query = query.eq('subcategory_id', subcategoryId);

        const { data, error: eventsError } = await query.limit(50);
        if (eventsError) throw eventsError;
        if (active) setEvents((data ?? []) as EventItem[]);
      } catch (loadError) {
        if (!active) return;
        console.error('Unable to load events', loadError);
        setEvents([]);
        setError(loadError instanceof Error ? loadError.message : 'Unable to load events');
      } finally {
        if (active) setLoading(false);
      }
    };
    void loadEvents();
    return () => { active = false; };
  }, [activeTab, searchQuery, regionFilter, categoryId, subcategoryId, userId, revision]);

  const handleCreateEvent = async () => {
    if (!userId) { toast.error(t('events.loginRequired')); return; }
    if (!newTitle || !newStartDate || !newEndDate) { toast.error(t('events.fillRequired')); return; }

    if (!window.confirm(tr('confirmPublishContent'))) return;
    const ownerId = resolveContentOwner(userId, identity, isAdmin);
    const extras = [
      newPrice ? `💰 ${newPrice}` : null,
      sourceUrl ? `🔗 ${sourceUrl}` : null,
    ].filter(Boolean).join('\n');
    const fullDescription = extras ? `${newDescription}\n\n${extras}`.trim() : newDescription;

    const { error } = await supabase.from('events').insert({
      title: newTitle, description: fullDescription,
      location: newLocation?.address || null,
      latitude: newLocation?.latitude ?? null,
      longitude: newLocation?.longitude ?? null,
      start_date: newStartDate, end_date: newEndDate,
      capacity: newCapacity ? parseInt(newCapacity) : null,
      is_virtual: newIsVirtual, organizer_id: ownerId,
      publication_identity: identity.identity,
      category_id: newCategoryId,
      image_url: newImageUrl || null,
    });

    if (error) toast.error(error.message);
    else {
      toast.success(t('events.created'));
      setCreateOpen(false);
      setNewTitle(''); setNewDescription(''); setNewLocation(null);
      setNewStartDate(''); setNewEndDate(''); setNewCapacity('');
      setNewCategoryId(null); setNewImageUrl(''); setNewPrice(''); setSourceUrl('');
      setRevision((value) => value + 1);
    }
  };

  const handleJoinEvent = async (eventId: string) => {
    if (!userId) { toast.error(t('events.loginRequired')); return; }
    if (!window.confirm(t('events.confirmParticipation'))) return;
    const { error: joinError } = await supabase.from('event_attendees').insert({ event_id: eventId, user_id: userId });
    if (joinError) {
      if (joinError.code === '23505') toast.info(t('events.alreadyJoined'));
      else toast.error(joinError.message);
    } else {
      toast.success(t('events.joined'));
      setRevision((value) => value + 1);
    }
  };

  const formatDate = (d: string) => {
    const locale = language === 'fr' ? 'fr-FR' : language === 'ru' ? 'ru-RU' : 'en-US';
    return new Date(d).toLocaleDateString(locale, { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="min-h-screen bg-background pb-20 md:pb-0">
      <AdBanner placement="banner" className="mx-4 my-3" />
      <div className="bg-muted/50 border-b border-border">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between mb-3">
            <h1 className="text-xl font-bold text-foreground">{t('events.title')}</h1>
            <Dialog open={createOpen} onOpenChange={setCreateOpen}>
              <DialogTrigger asChild>
                <Button size="sm" className="gap-1.5"><Plus className="h-4 w-4" />{t('events.create')}</Button>
              </DialogTrigger>
              <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
                <DialogHeader><DialogTitle>{t('events.createEvent')}</DialogTitle></DialogHeader>
                <div className="space-y-3">
                  <ContentIdentitySelector value={identity} onChange={setIdentity} />
                  <div className="rounded-lg border border-dashed border-primary/40 bg-primary/5 p-2 space-y-2">
                    <label className="text-xs font-medium text-foreground">🔗 {t('events.importFromUrl')}</label>
                    <div className="flex gap-2">
                      <Input
                        placeholder="https://eventbrite.com/..."
                        value={sourceUrl}
                        onChange={e => setSourceUrl(e.target.value)}
                        className="text-sm"
                      />
                      <Button type="button" size="sm" onClick={handleExtractFromUrl} disabled={extracting || !sourceUrl}>
                        {extracting ? t('common.loading') : t('events.extract')}
                      </Button>
                    </div>
                    <p className="text-[10px] text-muted-foreground">{t('events.extractionDescription')}</p>
                  </div>
                  {newImageUrl && (
                    <img src={newImageUrl} alt="" className="w-full h-32 object-cover rounded-lg border border-border" />
                  )}
                  <Input placeholder={t('events.imageUrl')} value={newImageUrl} onChange={e => setNewImageUrl(e.target.value)} className="text-xs" />
                  <Input placeholder={t('events.eventName')} value={newTitle} onChange={e => setNewTitle(e.target.value)} />
                  <Textarea placeholder={t('events.description')} value={newDescription} onChange={e => setNewDescription(e.target.value)} rows={3} />
                  <LocationPicker value={newLocation} onChange={setNewLocation} placeholder={t('events.location')} />
                  <Input placeholder={t('events.pricePlaceholder')} value={newPrice} onChange={e => setNewPrice(e.target.value)} className="text-sm" />
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-xs text-muted-foreground">{t('events.start')}</label>
                      <Input type="datetime-local" value={newStartDate} onChange={e => setNewStartDate(e.target.value)} />
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground">{t('events.end')}</label>
                      <Input type="datetime-local" value={newEndDate} onChange={e => setNewEndDate(e.target.value)} />
                    </div>
                  </div>
                  <Input placeholder={t('events.capacity')} type="number" value={newCapacity} onChange={e => setNewCapacity(e.target.value)} />
                  <div className="flex items-center gap-2">
                    <input type="checkbox" id="virtual" checked={newIsVirtual} onChange={e => setNewIsVirtual(e.target.checked)} />
                    <label htmlFor="virtual" className="text-sm">{t('events.online')}</label>
                  </div>
                  <Select value={newCategoryId ?? '__none__'} onValueChange={(v) => setNewCategoryId(v === '__none__' ? null : v)}>
                    <SelectTrigger className="text-xs"><SelectValue placeholder={t('events.category')} /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="__none__">{t('events.allCategories') || 'No category'}</SelectItem>
                      {categories.map(c => (
                        <SelectItem key={c.id} value={c.id}>
                          {language === 'fr' ? c.name_fr : language === 'ru' ? c.name_ru : c.name_en}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Button onClick={handleCreateEvent} className="w-full">{t('events.create')}</Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>

          <div className="flex gap-2">
            <Input value={searchQuery} onChange={e => setSearchQuery(e.target.value)} placeholder={t('events.searchEvents')} className="flex-1 h-10 text-sm bg-card" />
            <Button variant="outline" size="sm" onClick={() => setShowFilters(!showFilters)} className="gap-1">
              <Filter className="h-3.5 w-3.5" />
              <ChevronDown className={`h-3.5 w-3.5 transition-transform ${showFilters ? 'rotate-180' : ''}`} />
            </Button>
          </div>

          {showFilters && (
            <div className="mt-3 space-y-2">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <Select value={regionFilter} onValueChange={setRegionFilter}>
                  <SelectTrigger className="text-xs h-9"><SelectValue placeholder={t('events.region')} /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">{t('events.all')}</SelectItem>
                    {countries.map(c => (<SelectItem key={c.value} value={c.label}>{c.label}</SelectItem>))}
                  </SelectContent>
                </Select>
                <CategorySearchFilter
                  category={categoryId}
                  subcategory={subcategoryId}
                  onCategoryChange={setCategoryId}
                  onSubcategoryChange={setSubcategoryId}
                />
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="border-b border-border">
        <div className="container mx-auto px-4">
          <div className="h-48 md:h-64 rounded-lg my-3 overflow-hidden border border-border/50">
            <EventsMapbox events={events} />
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-4">
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="mb-4 w-full grid grid-cols-4 text-xs">
            <TabsTrigger value="upcoming" className="text-xs">{t('events.upcoming')}</TabsTrigger>
            <TabsTrigger value="popular" className="text-xs">{t('events.popular')}</TabsTrigger>
            <TabsTrigger value="my" className="text-xs">{t('events.my')}</TabsTrigger>
            <TabsTrigger value="past" className="text-xs">{t('events.past')}</TabsTrigger>
          </TabsList>

          <TabsContent value="upcoming"><EventGrid events={events} loading={loading} error={error} onRetry={() => setRevision((value) => value + 1)} onJoin={handleJoinEvent} onCreate={() => setCreateOpen(true)} formatDate={formatDate} t={t} /></TabsContent>
          <TabsContent value="popular"><EventGrid events={events} loading={loading} error={error} onRetry={() => setRevision((value) => value + 1)} onJoin={handleJoinEvent} onCreate={() => setCreateOpen(true)} formatDate={formatDate} t={t} /></TabsContent>
          <TabsContent value="my"><EventGrid events={events} loading={loading || authLoading} error={error} onRetry={() => setRevision((value) => value + 1)} onJoin={handleJoinEvent} onCreate={() => setCreateOpen(true)} requiresAuth={!authLoading && !userId} onSignIn={() => navigate('/auth')} emptyTitle={t('events.noMyEvents')} formatDate={formatDate} t={t} /></TabsContent>
          <TabsContent value="past"><EventGrid events={events} loading={loading} error={error} onRetry={() => setRevision((value) => value + 1)} onJoin={handleJoinEvent} onCreate={() => setCreateOpen(true)} formatDate={formatDate} t={t} /></TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

interface EventGridProps {
  events: EventItem[];
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  onJoin: (id: string) => void;
  onCreate: () => void;
  requiresAuth?: boolean;
  onSignIn?: () => void;
  emptyTitle?: string;
  formatDate: (d: string) => string;
  t: (key: string) => string;
}

const EventGrid: React.FC<EventGridProps> = ({ events, loading, error, onRetry, onJoin, onCreate, requiresAuth, onSignIn, emptyTitle, formatDate, t }) => {
  const tr = useConnectedT();
  if (loading) return <DataState loading />;
  if (error) return <DataState error={error} onRetry={onRetry} />;
  if (events.length === 0) return (
    <DataState
      empty
      emptyTitle={requiresAuth ? t('events.loginToSee') : emptyTitle || t('events.noEvents')}
      emptyDescription={requiresAuth ? t('events.myEventsDescription') : t('events.emptyDescription')}
      action={requiresAuth
        ? <Button variant="outline" onClick={onSignIn}>{t('activity.signIn')}</Button>
        : <Button variant="outline" onClick={onCreate}><Plus className="mr-1 h-4 w-4" />{t('events.create')}</Button>}
    />
  );

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
      {events.map(event => (
        <div key={event.id} className="bg-card border border-border rounded-xl overflow-hidden hover:shadow-md transition-shadow">
          <div className="h-32 bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center">
            {event.image_url ? (
              <img src={event.image_url} alt={event.title} className="w-full h-full object-cover" />
            ) : (
              <Calendar className="h-10 w-10 text-primary/30" />
            )}
          </div>
          <div className="p-3">
            <h3 className="font-semibold text-sm text-foreground line-clamp-1">{event.title}</h3>
            {event.publication_identity !== 'personal' && event.publication_identity && <Badge variant="secondary">{event.publication_identity === 'yat' ? tr('yatIdentity') : tr('adminIdentity')}</Badge>}
            <div className="space-y-1 mt-2">
              <div className="flex items-center text-xs text-muted-foreground">
                <Clock className="h-3 w-3 mr-1 shrink-0" />
                <span className="truncate">{formatDate(event.start_date)}</span>
              </div>
              {event.location && (
                <div className="flex items-center text-xs text-muted-foreground">
                  <MapPin className="h-3 w-3 mr-1 shrink-0" />
                  <span className="truncate">{event.location}</span>
                </div>
              )}
              <div className="flex items-center text-xs text-muted-foreground">
                <Users className="h-3 w-3 mr-1 shrink-0" />
                <span>{event.attendees_count || 0} {t('events.attendees')}</span>
                {event.capacity && <span className="ml-1">/ {event.capacity}</span>}
              </div>
            </div>
            {event.is_virtual && <Badge variant="secondary" className="text-[10px] mt-2">🌐 {t('events.online')}</Badge>}
            <MediaReferenceList ids={event.media_ids}/>{event.description && <p className="text-[11px] text-muted-foreground mt-2 line-clamp-2">{event.description}</p>}
            <Button size="sm" className="w-full mt-3 text-xs" onClick={() => onJoin(event.id)}>{t('events.participate')}</Button>
          </div>
        </div>
      ))}
    </div>
  );
};

const EventsMapbox: React.FC<{ events: EventItem[] }> = ({ events }) => {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<mapboxgl.Map | null>(null);

  useEffect(() => {
    if (!mapContainer.current || map.current) return;
    mapboxgl.accessToken = 'pk.eyJ1IjoibG92YWJsZSIsImEiOiJjbHRpY3B2MG0wMXVjMmtwNjlzOHV5dGxzIn0.a_bGOwlDWjFEeSbQ1SInjQ';
    map.current = new mapboxgl.Map({
      container: mapContainer.current, style: 'mapbox://styles/mapbox/light-v11',
      center: [2.35, 46.85], zoom: 3,
    });
    map.current.addControl(new mapboxgl.NavigationControl(), 'top-right');
    return () => { map.current?.remove(); map.current = null; };
  }, []);

  useEffect(() => {
    if (!map.current) return;
    document.querySelectorAll('.mapboxgl-marker').forEach(m => m.remove());
    events.forEach(event => {
      if (event.latitude != null && event.longitude != null) {
        const popup = new mapboxgl.Popup({ offset: 25 }).setHTML(
          `<div style="max-width:200px"><strong>${event.title}</strong><br/><small>${event.location || ''}</small></div>`
        );
        new mapboxgl.Marker({ color: '#3b82f6' })
          .setLngLat([event.longitude, event.latitude]).setPopup(popup).addTo(map.current!);
      }
    });
  }, [events]);

  return <div ref={mapContainer} className="w-full h-full" />;
};

export default Events;
