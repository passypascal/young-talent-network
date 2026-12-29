import {MediaReferenceList} from '@/components/media/MediaServiceLinks';
import MarketplaceMedia from '@/components/MarketplaceMedia';
import { imageUrl, mergeMedia } from '@/lib/marketplaceMedia';
import MemberShop from '@/components/admin/MemberShop';
import ContentIdentitySelector from '@/components/admin/ContentIdentitySelector';
import { ContentIdentity, resolveContentOwner } from '@/lib/contentIdentity';
import { useStaffPermissions } from '@/hooks/useStaffPermissions';
import { useConnectedT } from '@/i18n/connected';
import AdBanner from '@/components/AdBanner';
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search, Plus, Star, MapPin, ShoppingBag, Heart, MessageSquare, Eye, Upload, X, Image, Film, FileText, Loader2, Trash2, Package, Tag, CheckCircle2, XCircle, BadgeCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useLanguage } from '@/i18n/LanguageContext';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import DataState from '@/components/DataState';

interface MarketplaceListing {
  publication_identity?: string;
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  price: number;
  original_price: number | null;
  stock_status: string;
  condition: string | null;
  currency: string;
  category: string;
  type: string;
  location: string | null;
  media_urls: string[] | null;
  media_ids?: string[];
  likes_count: number;
  views_count: number;
  created_at: string;
  profiles?: { name: string; avatar_url: string | null };
}

const categories = ['All', 'Coaching', 'Equipment', 'Creative', 'Nutrition', 'Events', 'Digital', 'Fashion', 'Electronics', 'Home', 'Beauty', 'Other'];

const FEATURED_CATEGORIES = [
  { name: 'Coaching', icon: '🎯' },
  { name: 'Equipment', icon: '⚽' },
  { name: 'Creative', icon: '🎨' },
  { name: 'Nutrition', icon: '🥗' },
  { name: 'Events', icon: '🎤' },
  { name: 'Digital', icon: '💻' },
  { name: 'Fashion', icon: '👗' },
  { name: 'Electronics', icon: '📱' },
  { name: 'Home', icon: '🏠' },
  { name: 'Beauty', icon: '💄' },
];

const Marketplace: React.FC = () => {
  const { t } = useLanguage();
  const tr = useConnectedT();
  const staff = useStaffPermissions();
  const [params, setParams] = useSearchParams();
  const [identity, setIdentity] = useState<ContentIdentity>({ identity: 'personal', ownerId: null });
  const [editing, setEditing] = useState<MarketplaceListing | null>(null);
  useEffect(() => { const owner = params.get('createFor'); if (owner && (staff.isAdmin || owner === staff.userId)) { setIdentity({ identity: 'personal', ownerId: owner }); setDialogOpen(true); } }, [params, staff.isAdmin, staff.userId]);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [activeTab, setActiveTab] = useState('all');
  const [listings, setListings] = useState<MarketplaceListing[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sellerInfoUnavailable, setSellerInfoUnavailable] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);

  // Form state
  const [formTitle, setFormTitle] = useState('');
  const [formDesc, setFormDesc] = useState('');
  const [formPrice, setFormPrice] = useState('');
  const [formOriginalPrice, setFormOriginalPrice] = useState('');
  const [formStockStatus, setFormStockStatus] = useState('in_stock');
  const [formCondition, setFormCondition] = useState('new');
  const [formType, setFormType] = useState('product');
  const [formCategory, setFormCategory] = useState('');
  const [formLocation, setFormLocation] = useState('');
  const [mediaFiles, setMediaFiles] = useState<File[]>([]);
  const [mediaPreviews, setMediaPreviews] = useState<string[]>([]);
  const [publishing, setPublishing] = useState(false);
  const [imageLinks, setImageLinks] = useState<string[]>([]);
  const [urlInput, setUrlInput] = useState('');
  const [urlError, setUrlError] = useState('');
  const [checkingImage, setCheckingImage] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchListings = useCallback(async () => {
    setLoading(true);
    setError(null);
    setSellerInfoUnavailable(false);
    try {
      const { data, error: listingsError } = await supabase
        .from('marketplace_listings')
        .select('*')
        .eq('status', 'active')
        .order('created_at', { ascending: false });
      if (listingsError) throw listingsError;

      const items = (data ?? []) as MarketplaceListing[];
      const userIds = Array.from(new Set(items.map((item) => item.user_id).filter(Boolean)));
      if (userIds.length) {
        const { data: profiles, error: profilesError } = await supabase
          .from('profiles')
          .select('id,name,avatar_url')
          .in('id', userIds);
        if (profilesError) {
          console.error('marketplace seller enrichment error', profilesError);
          setSellerInfoUnavailable(true);
        } else {
          const profileMap = new Map((profiles ?? []).map((profile) => [profile.id, profile]));
          items.forEach((item) => { item.profiles = profileMap.get(item.user_id) || undefined; });
        }
      }
      setListings(items);
    } catch (loadError) {
      console.error('marketplace fetch error', loadError);
      setListings([]);
      setError(loadError instanceof Error ? loadError.message : 'Unable to load listings');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void fetchListings(); }, [fetchListings]);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (mediaFiles.length + imageLinks.length + (editing?.media_urls?.length ?? 0) + files.length > 10) {
      toast.error(tr('marketMediaLimit'));
      return;
    }
    const newFiles = [...mediaFiles, ...files];
    setMediaFiles(newFiles);

    // Generate previews
    files.forEach(file => {
      const url = URL.createObjectURL(file);
      setMediaPreviews(prev => [...prev, url]);
    });
  };

  const addImageLink = async () => {
    setUrlError('');
    const url = imageUrl(urlInput);
    if (!url) { setUrlError(tr('marketUrlInvalid')); return; }
    if (mediaFiles.length + imageLinks.length + (editing?.media_urls?.length ?? 0) >= 10) { setUrlError(tr('marketMediaLimit')); return; }
    setCheckingImage(true);
    try {
      await new Promise<void>((resolve, reject) => {
        const img = new window.Image();
        const timer = window.setTimeout(() => { img.src = ''; reject(new Error('timeout')); }, 15000);
        img.referrerPolicy = 'no-referrer';
        img.onload = () => { window.clearTimeout(timer); resolve(); };
        img.onerror = () => { window.clearTimeout(timer); reject(new Error('image')); };
        img.src = url;
      });
      setImageLinks(previous => mergeMedia(previous, [url]));
      setUrlInput('');
    } catch { setUrlError(tr('marketImageFailed')); }
    finally { setCheckingImage(false); }
  };

  const removeFile = (index: number) => {
    URL.revokeObjectURL(mediaPreviews[index]);
    setMediaFiles(prev => prev.filter((_, i) => i !== index));
    setMediaPreviews(prev => prev.filter((_, i) => i !== index));
  };

  const getFileIcon = (file: File) => {
    if (file.type.startsWith('image/')) return <Image className="h-4 w-4" />;
    if (file.type.startsWith('video/')) return <Film className="h-4 w-4" />;
    return <FileText className="h-4 w-4" />;
  };

  const isVideo = (file: File) => file.type.startsWith('video/');
  const isImage = (file: File) => file.type.startsWith('image/');

  const handlePublish = async () => {
    if (!formTitle.trim()) { toast.error('Title is required'); return; }

    if (!window.confirm(tr('confirmPublishContent'))) return;
    setPublishing(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { toast.error('Please sign in'); setPublishing(false); return; }

      const ownerId = resolveContentOwner(user.id, identity, staff.isAdmin);
      // Upload files
      const uploadedUrls: string[] = [];
      for (const file of mediaFiles) {
        const ext = file.name.split('.').pop();
        const path = `${user.id}/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
        const { error: uploadError } = await supabase.storage
          .from('marketplace-files')
          .upload(path, file);
        if (uploadError) throw uploadError;
        const { data: urlData } = supabase.storage
          .from('marketplace-files')
          .getPublicUrl(path);
        uploadedUrls.push(urlData.publicUrl);
      }

      const payload = {
        ...(!editing ? { user_id: ownerId, publication_identity: identity.identity } : {}),
        title: formTitle,
        description: formDesc || null,
        price: parseFloat(formPrice) || 0,
        original_price: formOriginalPrice ? parseFloat(formOriginalPrice) : null,
        stock_status: formStockStatus,
        condition: formCondition,
        type: formType,
        category: formCategory || 'Other',
        location: formLocation || null,
        media_urls: mergeMedia(editing?.media_urls ?? [], [...imageLinks, ...uploadedUrls]),
      };
      const query = supabase.from('marketplace_listings');
      const { error } = editing ? await query.update(payload).eq('id', editing.id) : await query.insert({ ...payload, user_id: ownerId, publication_identity: identity.identity });

      if (error) throw error;

      toast.success('Listing published!');
      setDialogOpen(false);
      resetForm();
      fetchListings();
    } catch (err: any) {
      toast.error(err.message || 'Failed to publish');
    } finally {
      setPublishing(false);
    }
  };

  useEffect(() => { if (params.get('compose') === '1') { const draft = sessionStorage.getItem('yat-companion-product'); if (draft) { setFormDesc(draft); setDialogOpen(true); sessionStorage.removeItem('yat-companion-product'); } } }, [params]);

  useEffect(() => { if (staff.isAdmin && params.get('official') === '1') { setIdentity({ identity: 'yat', ownerId: null }); setDialogOpen(true); } }, [params, staff.isAdmin]);

  const resetForm = () => {
    setEditing(null); setIdentity({ identity: 'personal', ownerId: null });
    setFormTitle(''); setFormDesc(''); setFormPrice(''); setFormOriginalPrice('');
    setFormStockStatus('in_stock'); setFormCondition('new');
    setFormType('product'); setFormCategory(''); setFormLocation('');
    mediaPreviews.forEach(url => URL.revokeObjectURL(url));
    setMediaFiles([]); setMediaPreviews([]); setImageLinks([]); setUrlInput(''); setUrlError('');
  };

  const filtered = listings.filter(item => {
    const matchSearch = item.title.toLowerCase().includes(search.toLowerCase());
    const matchCategory = selectedCategory === 'All' || item.category === selectedCategory;
    const matchType = activeTab === 'all' || item.type === activeTab;
    const selectedIdentity = params.get('identity');
    const seller = params.get('seller');
    return matchSearch && matchCategory && matchType && (!seller || item.user_id === seller) && (!selectedIdentity || item.publication_identity === selectedIdentity);
  });

  const hasFilters = Boolean(search.trim()) || selectedCategory !== 'All' || activeTab !== 'all' || Boolean(params.get('seller')) || Boolean(params.get('identity'));
  const resetFilters = () => {
    setSearch('');
    setSelectedCategory('All');
    setActiveTab('all');
    const next = new URLSearchParams(params);
    next.delete('seller');
    next.delete('identity');
    setParams(next, { replace: true });
  };

  const getMediaPreview = (urls: string[] | null, title = '') => <MarketplaceMedia key={(urls ?? []).join('|')} urls={urls} title={title} />;

  return (
    <div className="min-h-screen bg-background">
      {/* Hero */}
        <AdBanner placement="banner" className="mb-4" />
      <div className="bg-gradient-to-br from-primary/10 via-accent to-primary/5 px-4 py-8 md:py-12">
        <div className="max-w-4xl mx-auto text-center space-y-4">
          <div className="inline-flex items-center gap-2 bg-primary/10 text-primary px-4 py-1.5 rounded-full text-sm font-semibold">
            <ShoppingBag className="h-4 w-4" /> {t('marketplace.title')}
          </div>
          <h1 className="text-2xl md:text-4xl font-bold text-foreground">{t('marketplace.heroTitle')}</h1>
          <p className="text-muted-foreground max-w-xl mx-auto text-sm md:text-base">{t('marketplace.heroDesc')}</p>
          <div className="flex items-center gap-2 max-w-lg mx-auto mt-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder={t('marketplace.searchPlaceholder')} value={search} onChange={e => setSearch(e.target.value)} className="pl-10 bg-card border-border" />
            </div>
            <Dialog open={dialogOpen} onOpenChange={v => { setDialogOpen(v); if (!v) resetForm(); }}>
              <DialogTrigger asChild>
                <Button className="gap-1.5"><Plus className="h-4 w-4" /> {t('marketplace.sell')}</Button>
              </DialogTrigger>
              <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
                <DialogHeader><DialogTitle>{editing ? tr('editContent') : t('marketplace.createListing')}</DialogTitle></DialogHeader>
                <div className="space-y-4 pt-2">
                  {!editing && <ContentIdentitySelector value={identity} onChange={setIdentity} />}
                  {editing?.media_urls?.length ? <div className="flex gap-2 flex-wrap">{editing.media_urls.map(url => <div key={url} className="relative"><div className="h-20 w-24 rounded overflow-hidden bg-muted">{getMediaPreview([url], editing.title)}</div><Button size="icon" variant="destructive" className="absolute top-0 end-0 h-5 w-5" aria-label={tr('delete')} onClick={() => setEditing({ ...editing, media_urls: editing.media_urls?.filter(x => x !== url) ?? [] })}><X className="h-3 w-3" /></Button></div>)}</div> : null}
                  {/* Media Upload */}
                  <div>
                    <Label className="flex items-center gap-2 mb-2">
                      <Upload className="h-4 w-4" /> {tr('marketMedia')}
                    </Label>
                    <input
                      ref={fileInputRef}
                      type="file"
                      multiple
                      accept="image/*,video/*,.pdf,.doc,.docx"
                      onChange={handleFileSelect}
                      className="hidden"
                    />
                    <button type="button" onClick={() => fileInputRef.current?.click()} className="w-full border-2 border-dashed border-border rounded-lg p-6 text-center hover:border-primary/50 hover:bg-primary/5 transition-colors">
                      <Upload className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
                      <span className="block text-sm text-muted-foreground">{tr('marketUpload')}</span>
                      <span className="block text-xs text-muted-foreground mt-1">{tr('marketMediaLimit')}</span>
                    </button>
                    <div className="mt-3 space-y-2">
                      <Label htmlFor="market-image-url">{tr('marketImageUrl')}</Label>
                      <div className="flex gap-2 flex-wrap">
                        <Input id="market-image-url" type="url" value={urlInput} onChange={e => { setUrlInput(e.target.value); setUrlError(''); }} placeholder="https://…" className="flex-1 min-w-0" disabled={checkingImage} />
                        <Button type="button" variant="outline" onClick={addImageLink} disabled={checkingImage || !urlInput.trim()}>{checkingImage ? tr('marketCheckingImage') : tr('marketAddImage')}</Button>
                      </div>
                      <p className="text-xs text-muted-foreground">{tr('marketUrlHelp')}</p>
                      {urlError && <p role="alert" className="text-sm text-destructive">{urlError}</p>}
                      <div className="flex gap-2 flex-wrap">{imageLinks.map(url => <div key={url} className="relative h-24 w-24 rounded border overflow-hidden">{getMediaPreview([url], formTitle || tr('marketImageUrl'))}<Button type="button" size="icon" variant="destructive" className="absolute top-0 end-0 h-6 w-6" aria-label={tr('delete')} onClick={() => setImageLinks(previous => previous.filter(value => value !== url))}><X className="h-3 w-3" /></Button></div>)}</div>
                    </div>

                    {/* File previews */}
                    {mediaFiles.length > 0 && (
                      <div className="grid grid-cols-3 gap-2 mt-3">
                        {mediaFiles.map((file, i) => (
                          <div key={i} className="relative group rounded-lg overflow-hidden border border-border aspect-square bg-muted">
                            {isImage(file) ? (
                              <img src={mediaPreviews[i]} alt="" className="w-full h-full object-cover" />
                            ) : isVideo(file) ? (
                              <video src={mediaPreviews[i]} className="w-full h-full object-cover" muted />
                            ) : (
                              <div className="w-full h-full flex flex-col items-center justify-center gap-1 p-2">
                                <FileText className="h-8 w-8 text-muted-foreground" />
                                <span className="text-[10px] text-muted-foreground text-center line-clamp-2">{file.name}</span>
                              </div>
                            )}
                            <button
                              onClick={(e) => { e.stopPropagation(); removeFile(i); }}
                              className="absolute top-1 right-1 bg-destructive text-destructive-foreground rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                            >
                              <X className="h-3 w-3" />
                            </button>
                            <div className="absolute bottom-1 left-1 bg-black/60 text-white rounded px-1.5 py-0.5 text-[10px] flex items-center gap-1">
                              {getFileIcon(file)}
                              {(file.size / 1024 / 1024).toFixed(1)} MB
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div><Label>{t('marketplace.title_field')}</Label><Input value={formTitle} onChange={e => setFormTitle(e.target.value)} placeholder={t('marketplace.titlePlaceholder')} /></div>
                  <div><Label>{t('marketplace.description')}</Label><Textarea value={formDesc} onChange={e => setFormDesc(e.target.value)} placeholder={t('marketplace.descPlaceholder')} rows={3} /></div>
                  <div className="grid grid-cols-2 gap-3">
                    <div><Label>{t('marketplace.price')}</Label><Input type="number" value={formPrice} onChange={e => setFormPrice(e.target.value)} placeholder="0" /></div>
                    <div>
                      <Label>Prix initial (optionnel)</Label>
                      <Input type="number" value={formOriginalPrice} onChange={e => setFormOriginalPrice(e.target.value)} placeholder="Pour afficher remise" />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <Label>{t('marketplace.type')}</Label>
                      <Select value={formType} onValueChange={setFormType}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="product">{t('marketplace.product')}</SelectItem>
                          <SelectItem value="service">{t('marketplace.service')}</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label>Stock</Label>
                      <Select value={formStockStatus} onValueChange={setFormStockStatus}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="in_stock">{t('marketplace.inStock')}</SelectItem>
                          <SelectItem value="low_stock">{t('marketplace.lowStock')}</SelectItem>
                          <SelectItem value="out_of_stock">{t('marketplace.outOfStock')}</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <Label>{t('marketplace.category')}</Label>
                      <Select value={formCategory} onValueChange={setFormCategory}>
                        <SelectTrigger><SelectValue placeholder={t('marketplace.select')} /></SelectTrigger>
                        <SelectContent>
                          {categories.filter(c => c !== 'All').map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label>État</Label>
                      <Select value={formCondition} onValueChange={setFormCondition}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="new">Neuf</SelectItem>
                          <SelectItem value="like_new">Comme neuf</SelectItem>
                          <SelectItem value="used">Occasion</SelectItem>
                          <SelectItem value="refurbished">Reconditionné</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div>
                    <Label>Localisation</Label>
                    <Input value={formLocation} onChange={e => setFormLocation(e.target.value)} placeholder="Paris, France" />
                  </div>
                  <Button className="w-full" onClick={handlePublish} disabled={publishing || checkingImage}>
                    {publishing ? <><Loader2 className="h-4 w-4 animate-spin mr-2" />{t('marketplace.publishing')}</> : t('marketplace.publish')}
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </div>

      {(() => { const official = listings.filter(i => i.publication_identity === 'yat'); const certified = params.get('identity') === 'yat'; return <section className="max-w-5xl mx-auto px-4 pt-4" aria-label={tr('officialShop')}>
        <div className="flex items-center justify-between gap-2 flex-wrap mb-3">
          <h2 className="text-base font-bold flex items-center gap-2"><BadgeCheck className="h-5 w-5 text-primary" />{tr('officialShop')}</h2>
          <Button size="sm" variant={certified ? 'default' : 'outline'} aria-pressed={certified} onClick={() => { const next = new URLSearchParams(params); certified ? next.delete('identity') : next.set('identity', 'yat'); setParams(next, { replace: true }); }} className="gap-1.5"><BadgeCheck className="h-4 w-4" />{tr('certifiedFilter')}</Button>
        </div>
        {official.length ? <div className="flex gap-3 overflow-x-auto pb-2">{official.slice(0, 8).map(item => <Link key={item.id} to={`/marketplace?identity=yat`} className="w-40 shrink-0 rounded-lg border bg-card overflow-hidden hover:border-primary"><div className="aspect-square bg-muted">{getMediaPreview(item.media_urls, item.title)}</div><div className="p-2"><p className="text-sm font-medium line-clamp-1">{item.title}</p><p className="text-sm font-bold text-primary">{item.price ?? ''}</p></div></Link>)}</div>
          : <p className="text-sm text-muted-foreground rounded-lg border border-dashed p-4">{tr('officialEmpty')}{staff.isAdmin && <> <Link className="text-primary underline" to="/marketplace?official=1">{tr('officialCreate')}</Link></>}</p>}
      </section>; })()}
      {staff.isAdmin && staff.userId && <div className="max-w-5xl mx-auto px-4"><MemberShop userId={staff.userId} identity="yat" /></div>}
      {/* Filters */}
      <div className="px-4 py-4 border-b border-border">
        <div className="max-w-5xl mx-auto">
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <div className="flex items-center justify-between gap-4 flex-wrap">
              <TabsList className="bg-muted">
                <TabsTrigger value="all">{t('marketplace.all')}</TabsTrigger>
                <TabsTrigger value="product">{t('marketplace.products')}</TabsTrigger>
                <TabsTrigger value="service">{t('marketplace.services')}</TabsTrigger>
              </TabsList>
              <div className="flex gap-1.5 overflow-x-auto">
                {categories.map(cat => (
                  <Button key={cat} variant={selectedCategory === cat ? 'default' : 'outline'} size="sm" onClick={() => setSelectedCategory(cat)} className="text-xs whitespace-nowrap">{cat === 'All' ? t('marketplace.all') : cat}</Button>
                ))}
              </div>
            </div>
          </Tabs>
        </div>
      </div>

      {/* Featured Categories (Nengoo-inspired) */}
      <div className="px-4 py-4 max-w-5xl mx-auto">
        <h2 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
          <Tag className="h-4 w-4 text-primary" /> {t('marketplace.popularCategories')}
        </h2>
        <div className="flex gap-3 overflow-x-auto pb-2 -mx-1 px-1">
          {FEATURED_CATEGORIES.map(cat => {
            const active = selectedCategory === cat.name;
            return (
              <button
                key={cat.name}
                onClick={() => setSelectedCategory(active ? 'All' : cat.name)}
                className={`shrink-0 flex flex-col items-center justify-center gap-1 w-20 h-20 rounded-xl border transition-all ${active ? 'bg-primary text-primary-foreground border-primary shadow-md scale-105' : 'bg-card border-border hover:border-primary/40 hover:bg-accent'}`}
              >
                <span className="text-2xl">{cat.icon}</span>
                <span className="text-[10px] font-medium text-center line-clamp-1 px-1">{cat.name}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Listings Grid */}
      <div className="px-4 pb-6 max-w-5xl mx-auto">
        <DataState
          loading={loading}
          error={error}
          onRetry={() => void fetchListings()}
          empty={!loading && !error && filtered.length === 0}
          emptyTitle={hasFilters ? t('marketplace.noFilteredListings') : t('marketplace.noListings')}
          emptyDescription={hasFilters ? t('marketplace.noFilteredDescription') : t('marketplace.emptyDescription')}
          action={hasFilters ? <Button variant="outline" onClick={resetFilters}>{t('marketplace.resetFilters')}</Button> : undefined}
        >
          {sellerInfoUnavailable && <p className="mb-3 text-sm text-muted-foreground">{t('marketplace.sellerInfoUnavailable')}</p>}
          {!loading && !error && filtered.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map(item => {
              const discount = item.original_price && item.original_price > item.price
                ? Math.round((1 - item.price / item.original_price) * 100)
                : 0;
              const stock = item.stock_status || 'in_stock';
              return (
              <div key={item.id} className="bg-card border border-border rounded-xl overflow-hidden hover:shadow-lg transition-all group">
                <div className="h-48 bg-gradient-to-br from-muted to-accent flex items-center justify-center relative overflow-hidden">
                  {getMediaPreview(item.media_urls, item.title) || (
                    <ShoppingBag className="h-12 w-12 text-muted-foreground/30" />
                  )}
                  {/* Stock badge top-left */}
                  <div className={`absolute top-2 left-2 rounded-full px-2 py-0.5 text-[10px] font-semibold flex items-center gap-1 ${
                    stock === 'in_stock' ? 'bg-emerald-500 text-white' :
                    stock === 'low_stock' ? 'bg-amber-500 text-white' :
                    'bg-destructive text-destructive-foreground'
                  }`}>
                    {stock === 'in_stock' ? <><CheckCircle2 className="h-2.5 w-2.5" />{t('marketplace.inStock')}</> :
                     stock === 'low_stock' ? <><Package className="h-2.5 w-2.5" />{t('marketplace.lowStock')}</> :
                     <><XCircle className="h-2.5 w-2.5" />{t('marketplace.outOfStock')}</>}
                  </div>
                  {/* Discount badge top-right */}
                  {discount > 0 && (
                    <div className="absolute top-2 right-2 bg-red-500 text-white rounded-full px-2 py-0.5 text-[11px] font-bold shadow">
                      -{discount}%
                    </div>
                  )}
                  {item.media_urls && item.media_urls.length > 1 && (
                    <div className="absolute bottom-2 right-2 bg-black/60 text-white rounded-full px-2 py-0.5 text-xs flex items-center gap-1">
                      <Image className="h-3 w-3" /> {item.media_urls.length}
                    </div>
                  )}
                </div>
                <div className="p-4 space-y-2">
                  <div className="flex items-start justify-between">
                    <div className="min-w-0">
                      <h3 className="font-semibold text-sm text-foreground line-clamp-1">{item.title}</h3><MediaReferenceList ids={item.media_ids}/>
                      <p className="text-xs text-muted-foreground line-clamp-2 mt-0.5">{item.description}</p>
                    </div>
                    <Badge variant={item.type === 'service' ? 'default' : 'secondary'} className="text-[10px] shrink-0 ml-2">
                      {item.type === 'service' ? t('marketplace.service') : t('marketplace.product')}
                    </Badge>
                  </div>
                  {(staff.isAdmin || staff.userId === item.user_id) && <Button size="sm" variant="outline" onClick={() => { setEditing(item); setFormTitle(item.title); setFormDesc(item.description ?? ''); setFormPrice(String(item.price)); setFormOriginalPrice(item.original_price ? String(item.original_price) : ''); setFormStockStatus(item.stock_status); setFormCondition(item.condition ?? 'new'); setFormType(item.type); setFormCategory(item.category); setFormLocation(item.location ?? ''); setDialogOpen(true); }}>{tr('editContent')}</Button>}
                  {item.location && (
                    <div className="flex items-center gap-2 text-xs text-muted-foreground"><MapPin className="h-3 w-3" /> {item.location}</div>
                  )}
                  <div className="flex items-center justify-between pt-2 border-t border-border">
                    <div className="flex items-baseline gap-2">
                      <span className="text-lg font-bold text-primary">{item.currency}{item.price}</span>
                      {discount > 0 && (
                        <span className="text-xs text-muted-foreground line-through">{item.currency}{item.original_price}</span>
                      )}
                    </div>
                    <div className="flex items-center gap-3 text-xs text-muted-foreground">
                      <span className="flex items-center gap-0.5"><Heart className="h-3 w-3" />{item.likes_count}</span>
                      <span className="flex items-center gap-0.5"><Eye className="h-3 w-3" />{item.views_count}</span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between pt-1">
                    <Link to={item.publication_identity === 'yat' ? `/marketplace?seller=${item.user_id}&identity=yat` : `/talent/${item.user_id}`} className="flex items-center gap-1.5 group/author hover:text-primary transition-colors">
                      <div className="h-6 w-6 rounded-full bg-muted flex items-center justify-center text-[10px] font-bold text-muted-foreground overflow-hidden">
                        {item.profiles?.avatar_url ? (
                          <img src={item.profiles.avatar_url} alt="" className="h-full w-full object-cover" />
                        ) : (item.profiles?.name?.charAt(0) || 'U')}
                      </div>
                      <span className="text-xs text-muted-foreground group-hover/author:text-primary">{item.publication_identity === 'yat' ? tr('yatIdentity') : item.publication_identity === 'admin' ? tr('adminIdentity') : item.profiles?.name || 'User'}</span>
                    </Link>
                    <Link to={`/messages?to=${item.user_id}`}>
                      <Button size="sm" variant="outline" className="h-7 text-xs gap-1" disabled={stock === 'out_of_stock'}>
                        <MessageSquare className="h-3 w-3" /> {t('marketplace.contact')}
                      </Button>
                    </Link>
                  </div>
                </div>
              </div>
            );})}
          </div>
          )}
        </DataState>
      </div>
    </div>
  );
};

export default Marketplace;
