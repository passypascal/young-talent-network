import TrackDownload from '@/components/media/TrackDownload';
import CreatorFollow from '@/components/media/CreatorFollow';
import React,{useState} from 'react';
import {Link,useSearchParams} from 'react-router-dom';
import {useQuery,useMutation,useQueryClient} from '@tanstack/react-query';
import {supabase} from '@/integrations/supabase/client';
import {useMusicPlayer,MusicTrack} from '@/contexts/MusicPlayerContext';
import {useConnectedT} from '@/i18n/connected';
import {useLanguage} from '@/i18n/LanguageContext';
import {resolveMedia,safeMediaSearch} from '@/lib/mediaLibrary';
import {GENRES,STYLES} from '@/components/music/musicConstants';
import MediaPublishDialog from '@/components/media/MediaPublishDialog';
import DataState from '@/components/DataState';
import {AdBanner} from '@/components/AdBanner';
import {Tabs,TabsList,TabsTrigger} from '@/components/ui/tabs';
import {Button} from '@/components/ui/button';
import {Input} from '@/components/ui/input';
import {Card} from '@/components/ui/card';
import {Select,SelectContent,SelectItem,SelectTrigger,SelectValue} from '@/components/ui/select';
import {Dialog,DialogContent,DialogHeader,DialogTitle,DialogTrigger} from '@/components/ui/dialog';
import {Play,Pause,Heart,Music as MusicIcon,Disc3,Plus} from 'lucide-react';
import {toast} from 'sonner';
interface Album {id:string;title:string;cover_url:string|null;year:number|null;user_id:string;}
function TrackRow({track,queue,uid,onChanged}:{track:any;queue:MusicTrack[];uid?:string|null;onChanged:()=>void}){
 const p=useMusicPlayer(),tr=useConnectedT(),[error,setError]=useState(false); const qc=useQueryClient();
 const liked=useQuery({queryKey:['music-like',track.id,uid],enabled:!!uid&&!track.source,queryFn:async()=>{const {data,error}=await supabase.from('music_likes').select('id').eq('track_id',track.id).eq('user_id',uid!).maybeSingle();if(error)throw error;return data}});
 const like=useMutation({mutationFn:async()=>{if(!uid)throw Error(tr('signIn'));const res=liked.data?await supabase.from('music_likes').delete().eq('id',liked.data.id):await supabase.from('music_likes').insert({track_id:track.id,user_id:uid});if(res.error)throw res.error},onSuccess:()=>{qc.invalidateQueries({queryKey:['music-like',track.id]});qc.invalidateQueries({queryKey:['music-library']})},onError:()=>toast.error(tr('error'))});
 return <Card role="article" className="p-3 flex flex-wrap sm:flex-nowrap gap-3 items-center"><div className="h-12 w-12 rounded-lg bg-muted shrink-0 overflow-hidden flex items-center justify-center">{track.cover_url&&!error?<img src={track.cover_url} alt="" loading="lazy" onError={()=>setError(true)} className="w-full h-full object-cover"/>:<MusicIcon className="h-6 w-6 text-primary"/>}</div><div className="flex-1 min-w-[120px]"><p className="font-medium text-sm truncate">{track.title}</p><Link className="text-xs text-primary" to={`/talent/${track.user_id}`}>{track.artist_name||tr('mediaArtist')}</Link><p className="text-xs text-muted-foreground">{[track.genre,track.style].filter(Boolean).join(' · ')}{track.plays_count!=null&&` · ▶ ${track.plays_count}`}</p></div><div className="flex flex-wrap justify-end gap-1 max-w-full sm:max-w-40">
 {!track.source&&<Button variant="ghost" size="icon" aria-label="♥" aria-pressed={!!liked.data} disabled={like.isPending||liked.isError} onClick={()=>like.mutate()}><Heart className={liked.data?'h-4 w-4 fill-primary text-primary':'h-4 w-4'}/></Button>}
 <Button variant="outline" size="icon" aria-label={tr('mediaQueue')} onClick={()=>p.enqueue(track)}><Plus className="h-4 w-4"/></Button><Button aria-label={tr(p.current?.id===track.id&&p.isPlaying?'mediaPause':'mediaPlay')} size="icon" onClick={()=>p.current?.id===track.id?p.toggle():p.playTrack(track,queue)}>{p.current?.id===track.id&&p.isPlaying?<Pause className="h-4 w-4"/>:<Play className="h-4 w-4"/>}</Button>
 <TrackDownload track={track}/><CreatorFollow creatorId={track.user_id} userId={uid}/>{uid===track.user_id&&!track.source&&<MediaPublishDialog kind="audio" row={track} onDone={onChanged}/>}
 </div></Card>;
}
export default function Music(){
 const tr=useConnectedT(),{t}=useLanguage();const [params,setParams]=useSearchParams();const tab=params.get('tab')||'discover',page=Math.max(0,Number(params.get('page'))||0),search=params.get('q')||'',genre=params.get('genre')||'all',style=params.get('style')||'all',origin=params.get('origin')||'all';const [draft,setDraft]=useState(search);
 const set=(key:string,v:string)=>setParams(p=>{const n=new URLSearchParams(p);n.set(key,v);if(key!=='page')n.delete('page');return n},{replace:true});
 const user=useQuery({queryKey:['media-current-user'],queryFn:async()=>{const {data}=await supabase.auth.getUser();return data.user?.id||null}});
 const tracks=useQuery({queryKey:['music-tracks',page,search,genre,style,origin],enabled:tab==='discover',queryFn:async()=>{let query=supabase.from('music_tracks').select('*',{count:'exact'}).order('created_at',{ascending:false}).order('id',{ascending:false});if(genre!=='all')query=query.eq('genre',genre);if(style!=='all')query=query.eq('style',style);if(origin!=='all')query=query.eq('origin',origin);
 if(search){const album=await supabase.from('music_albums').select('id').ilike('title',`%${safeMediaSearch(search)}%`).limit(100);if(album.error)throw album.error;query=query.or(`title.ilike.%${safeMediaSearch(search)}%,artist_name.ilike.%${safeMediaSearch(search)}%${album.data.length?',album_id.in.('+album.data.map(a=>a.id).join(',')+')':''}`);}
 const result=await query.range(page*12,page*12+11).abortSignal(AbortSignal.timeout(15000));if(result.error)throw result.error;
 let legacy=supabase.from('talent_media').select('*',{count:'exact'}).eq('media_type','audio').order('created_at',{ascending:false}).order('id',{ascending:false});if(search)legacy=legacy.ilike('title',`%${safeMediaSearch(search)}%`);if(genre!=='all')legacy=legacy.eq('category',genre);
 const old=style==='all'&&origin==='all'?await legacy.range(page*12,page*12+11).abortSignal(AbortSignal.timeout(15000)):{data:[],error:null,count:0};if(old.error)throw old.error;
 const modern=await Promise.all((result.data||[]).map(resolveMedia));const oldRows=await Promise.all((old.data||[]).map(resolveMedia));const converted=oldRows.map(m=>({...m,audio_url:m.url,genre:m.category,style:null,origin:'human' as const,source:'legacy' as const}));return {rows:[...modern,...converted],count:Math.max(result.count||0,old.count||0)};
 }});
 const library=useQuery({queryKey:['music-library',user.data],enabled:!!user.data&&tab!=='discover',queryFn:async()=>{const uid=user.data!;const [own,likes,albums,lists]=await Promise.all([supabase.from('music_tracks').select('*').eq('user_id',uid).order('created_at',{ascending:false}).limit(100),supabase.from('music_likes').select('music_tracks(*)').eq('user_id',uid).limit(100),supabase.from('music_albums').select('*').eq('user_id',uid).order('created_at',{ascending:false}).limit(100),supabase.from('music_playlists').select('*').eq('user_id',uid).order('created_at',{ascending:false}).limit(100)]);for(const r of [own,likes,albums,lists])if(r.error)throw r.error;return {own:await Promise.all((own.data||[]).map(resolveMedia)),likes:await Promise.all((likes.data||[]).map((l:any)=>l.music_tracks).filter(Boolean).map(resolveMedia)),albums:albums.data||[],lists:lists.data||[]}}});
 const opts=(key:string,value:string,items:string[])=> <Select value={value} onValueChange={v=>set(key,v)}><SelectTrigger aria-label={key}><SelectValue/></SelectTrigger><SelectContent><SelectItem value="all">{tr('all')}</SelectItem>{items.map(g=><SelectItem value={g} key={g}>{g}</SelectItem>)}</SelectContent></Select>;
 const render=(rows:any[])=>rows.map(track=><TrackRow key={track.id} track={track} queue={rows as MusicTrack[]} uid={user.data} onChanged={()=>library.refetch()}/>);
 return <div className="max-w-6xl mx-auto p-4 pb-36 space-y-5"><AdBanner placement="banner"/><header className="rounded-2xl border p-6 bg-gradient-to-br from-primary/20 via-card to-card"><h1 className="text-2xl font-bold flex items-center gap-2"><Disc3 className="text-primary"/>YAT Music</h1><p className="text-muted-foreground text-sm mt-1">{tr('mediaHome')} · {tr('mediaNew')}</p></header><div className="flex flex-wrap gap-2 justify-between"><Tabs value={tab} onValueChange={v=>set('tab',v)}><TabsList><TabsTrigger value="discover">{tr('discover')}</TabsTrigger><TabsTrigger value="library">{tr('mediaMine')}</TabsTrigger><TabsTrigger value="creator">{tr('mediaPublish')}</TabsTrigger></TabsList></Tabs><Button asChild variant="outline"><Link to="/media">YAT Media</Link></Button></div>
 {tab==='discover'?<><form onSubmit={e=>{e.preventDefault();set('q',draft)}} className="flex gap-2"><Input aria-label={tr('mediaSearch')} placeholder={tr('mediaSearch')} value={draft} onChange={e=>setDraft(e.target.value)}/><Button>{tr('mediaSearch')}</Button></form><div className="grid grid-cols-3 gap-2">{opts('genre',genre,GENRES)}{opts('style',style,STYLES)}{opts('origin',origin,['human','ai'])}</div><DataState loading={tracks.isPending} error={tracks.isError?'error':null} onRetry={()=>tracks.refetch()} empty={!tracks.data?.rows.length} emptyTitle={tr('mediaEmpty')} emptyDescription={tr('mediaEmptyHint')}><div className="space-y-2">{render(tracks.data?.rows||[])}</div><div className="flex gap-3 justify-center mt-4"><Button variant="outline" disabled={!page} onClick={()=>set('page',String(page-1))}>{tr('mediaPrevious')}</Button><span>{page+1}</span><Button variant="outline" disabled={(page+1)*12>=(tracks.data?.count||0)} onClick={()=>set('page',String(page+1))}>{tr('mediaNext')}</Button></div></DataState></>:!user.data?<p>{tr('signIn')}</p>:<DataState loading={library.isPending} error={library.isError?'error':null} onRetry={()=>library.refetch()}>
 <div className="flex gap-2 flex-wrap"><MediaPublishDialog kind="audio" albums={library.data?.albums} onDone={()=>library.refetch()}/><CreateAlbumDialog onDone={()=>library.refetch()}/></div><h2 className="font-semibold mt-4">{tr('mediaMine')}</h2><DataState empty={!library.data?.own.length} emptyTitle={tr('mediaEmpty')}><div className="space-y-2">{render(library.data?.own||[])}</div></DataState><h2 className="font-semibold mt-4">♥</h2><DataState empty={!library.data?.likes.length} emptyTitle={tr('mediaEmpty')}><div className="space-y-2">{render(library.data?.likes||[])}</div></DataState><h2 className="font-semibold mt-4">Albums</h2><div className="grid grid-cols-2 md:grid-cols-4 gap-3">{library.data?.albums.map(a=><Card key={a.id} className="p-3">{a.cover_url&&<img src={a.cover_url} alt={a.title} className="w-full aspect-square rounded object-cover" loading="lazy"/>}<p>{a.title}</p><p className="text-xs text-muted-foreground">{a.year}</p></Card>)}</div><MusicPlaylists lists={library.data?.lists||[]} tracks={library.data?.own||[]} uid={user.data!} onDone={()=>library.refetch()}/>
 </DataState>}</div>;
}
function MusicPlaylists({lists,tracks,uid,onDone}:{lists:any[];tracks:any[];uid:string;onDone:()=>void}){
 const tr=useConnectedT(),qc=useQueryClient(),p=useMusicPlayer();const [title,setTitle]=useState(''),[selected,setSelected]=useState(''),[track,setTrack]=useState('');
 const content=useQuery({queryKey:['music-playlist',selected],enabled:!!selected,queryFn:async()=>{const {data,error}=await supabase.from('music_playlist_tracks').select('id,music_tracks(*)').eq('playlist_id',selected).order('position').limit(100);if(error)throw error;return Promise.all((data||[]).map((r:any)=>r.music_tracks).filter(Boolean).map(resolveMedia))}});
 const mutation=useMutation({mutationFn:async(action:string)=>{const res=action==='create'?await supabase.from('music_playlists').insert({user_id:uid,title:title.trim(),is_public:false}):await supabase.from('music_playlist_tracks').insert({playlist_id:selected,track_id:track,added_by:uid,position:(content.data?.length||0)+1});if(res.error)throw res.error},onSuccess:()=>{setTitle('');onDone();qc.invalidateQueries({queryKey:['music-playlist',selected]})},onError:()=>toast.error(tr('error'))});
 return <section className="space-y-3 mt-5"><h2 className="font-semibold">{tr('mediaPlaylists')}</h2><div className="flex gap-2"><Input aria-label="Playlist" value={title} onChange={e=>setTitle(e.target.value)} maxLength={100}/><Button variant="outline" disabled={!title.trim()||mutation.isPending} onClick={()=>mutation.mutate('create')}>{tr('confirm')}</Button></div><Select value={selected} onValueChange={setSelected}><SelectTrigger aria-label="Playlist"><SelectValue placeholder="Playlist"/></SelectTrigger><SelectContent>{lists.map(l=><SelectItem key={l.id} value={l.id}>{l.title}</SelectItem>)}</SelectContent></Select>{selected&&<><Select value={track} onValueChange={setTrack}><SelectTrigger aria-label={tr('mediaMine')}><SelectValue placeholder={tr('mediaMine')}/></SelectTrigger><SelectContent>{tracks.map(t=><SelectItem key={t.id} value={t.id}>{t.title}</SelectItem>)}</SelectContent></Select><Button disabled={!track||mutation.isPending} onClick={()=>mutation.mutate('add')}>{tr('confirm')}</Button><DataState loading={content.isPending} error={content.isError?'error':null} onRetry={()=>content.refetch()} empty={!content.data?.length}>{content.data?.map((t:any)=><Button key={t.id} variant="ghost" onClick={()=>p.playTrack(t,content.data as MusicTrack[])}>{t.title}</Button>)}</DataState></>}</section>;
}
const uploadFile = async (file: File, folder: string, contentType?: string) => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('not auth');
  const ext = (file.name.split('.').pop() || 'bin').toLowerCase();
  const path = `${user.id}/${folder}/${Date.now()}.${ext}`;
  const { error } = await supabase.storage.from('profile-files').upload(path, file, {
    contentType: contentType || file.type || 'application/octet-stream',
    upsert: false,
  });
  if (error) throw error;
  return supabase.storage.from('profile-files').getPublicUrl(path).data.publicUrl;
};

const CreateAlbumDialog: React.FC<{ onDone: () => void }> = ({ onDone }) => {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [year, setYear] = useState('');
  const [cover, setCover] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirmed,setConfirmed]=useState(false);
  const tr=useConnectedT();

  const submit = async () => {
    if (!title) { toast.error('Titre requis'); return; }
    if(!confirmed){setConfirmed(true);return;}
    setBusy(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Connectez-vous');
      const cover_url = cover ? await uploadFile(cover, 'album-cover') : null;
      const { error } = await supabase.from('music_albums').insert({
        user_id: user.id, title, cover_url, year: year ? parseInt(year) : null,
      });
      if (error) throw error;
      toast.success('Album créé !');
      setOpen(false); setTitle(''); setYear(''); setCover(null);
      onDone();
    } catch (e: any) { toast.error(e.message); }
    finally { setBusy(false); }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button size="sm" variant="outline" className="gap-1.5"><Disc3 className="h-4 w-4" />Créer un album</Button></DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Nouvel album</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <Input placeholder="Titre de l'album" value={title} onChange={e => setTitle(e.target.value)} />
          <Input placeholder="Année (ex: 2026)" type="number" value={year} onChange={e => setYear(e.target.value)} />
          <div>
            <label className="text-xs text-muted-foreground">Pochette</label>
            <Input type="file" accept="image/*" onChange={e => setCover(e.target.files?.[0] || null)} />
          </div>
          <Button onClick={submit} disabled={busy} className="w-full">{busy ? 'Création…' : confirmed ? tr('mediaConfirm') : tr('mediaPreview')}</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

