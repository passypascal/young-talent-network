import MediaPlaylists from '@/components/media/MediaPlaylists';
import React,{useState} from 'react';
import {Link,Navigate,useSearchParams} from 'react-router-dom';
import {useQuery} from '@tanstack/react-query';
import {supabase} from '@/integrations/supabase/client';
import {useLanguage} from '@/i18n/LanguageContext';
import {useConnectedT} from '@/i18n/connected';
import {useYatCategories} from '@/hooks/useYatCategories';
import {effectiveMediaType,resolveMedia,safeMediaSearch} from '@/lib/mediaLibrary';
import {Button} from '@/components/ui/button';
import {Input} from '@/components/ui/input';
import {Tabs,TabsList,TabsTrigger} from '@/components/ui/tabs';
import {Select,SelectContent,SelectItem,SelectTrigger,SelectValue} from '@/components/ui/select';
import {Camera,Video,Music,Play,Images} from 'lucide-react';
import DataState from '@/components/DataState';
import SaveButton from '@/components/SaveButton';
import MediaPublishDialog from '@/components/media/MediaPublishDialog';
import {mediaCountries,mediaLanguages} from '@/lib/mediaInternational';
export default function Media(){
 const {t,language:uiLanguage}=useLanguage(),tr=useConnectedT(),cats=useYatCategories();const [params,setParams]=useSearchParams();const tab=params.get('tab')||'home',page=Math.max(0,Number(params.get('page'))||0),search=params.get('q')||'',category=params.get('category')||'all',country=params.get('country')||'all',language=params.get('language')||'',scope=params.get('scope')||'all',sort=params.get('sort')||'new';
 const before=params.get('before')||'',after=params.get('after')||'';
 const [draft,setDraft]=useState(search);const set=(key:string,value:string)=>setParams(p=>{const next=new URLSearchParams(p);value?next.set(key,value):next.delete(key);if(key!=='page')next.delete('page');return next},{replace:true});
 const user=useQuery({queryKey:['media-current-user'],queryFn:async()=>{const {data,error}=await supabase.auth.getUser();if(error&&error.name!=='AuthSessionMissingError')throw error;return data.user?.id||null}});
 const q=useQuery({queryKey:['media-library',tab,page,search,category,country,language,scope,sort,before,after,user.data],enabled:!['shorts','music'].includes(tab)&&!user.isPending,queryFn:async()=>{
 let query=supabase.from('talent_media').select('*',{count:'exact'}).order(sort==='popular'?'viewers_count':sort==='featured'?'featured':'created_at',{ascending:false}).order('created_at',{ascending:false}).order('id',{ascending:false});
 if(tab==='photo')query=query.in('media_type',['image','photo']).not('url','ilike','%.mp4%').not('url','ilike','%.webm%').not('url','ilike','%.mov%');
 else if(tab==='video')query=query.or('media_type.eq.video,and(media_type.in.(image,photo),url.ilike.%.mp4%)');else query=query.in('media_type',['image','photo','video','audio']);
 if(before)query=query.lte('created_at',before+'T23:59:59Z');if(after)query=query.gte('created_at',after+'T00:00:00Z');if(category!=='all')query=query.eq('category',category);if(country!=='all')query=query.eq('country',country);if(language&&language!=='all')query=query.eq('language',language);if(search)query=query.or(`title.ilike.%${safeMediaSearch(search)}%,description.ilike.%${safeMediaSearch(search)}%`);
 if(scope==='following'){if(!user.data)return {rows:[],count:0};const follows=await supabase.from('media_follows').select('creator_id').eq('user_id',user.data);if(follows.error)throw follows.error;if(!follows.data.length)return {rows:[],count:0};query=query.in('user_id',follows.data.map(f=>f.creator_id))}
 if(scope==='mine'){if(!user.data)return {rows:[],count:0};query=query.eq('user_id',user.data)}
 if(scope==='history'){if(!user.data)return {rows:[],count:0};const history=await supabase.from('media_watch_history').select('media_id').eq('user_id',user.data).order('updated_at',{ascending:false}).limit(500);if(history.error)throw history.error;if(!history.data.length)return {rows:[],count:0};query=query.in('id',history.data.map(h=>h.media_id))}
 const {data,error,count}=await query.range(page*12,page*12+11).abortSignal(AbortSignal.timeout(15000));if(error)throw error;
 const rows=await Promise.all((data||[]).map(resolveMedia));const ids=[...new Set(rows.map(m=>m.user_id))];const profiles=ids.length?await supabase.from('profiles').select('id,name,avatar_url').in('id',ids):{data:[],error:null};if(profiles.error)throw profiles.error;
 return {rows:rows.map(m=>({...m,profile:profiles.data?.find(p=>p.id===m.user_id)})),count:count||0};
 }});
 if(tab==='shorts')return <Navigate to={params.get('v')?`/shorts?v=${params.get('v')}`:'/shorts'} replace/>;if(tab==='music')return <Navigate to="/music" replace/>;
 const choose=(label:string,value:string,key:string,opts:{value:string,label:string}[])=> <Select value={value} onValueChange={v=>set(key,v)}><SelectTrigger aria-label={label}><SelectValue/></SelectTrigger><SelectContent><SelectItem value="all">{label}</SelectItem>{opts.map(o=><SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}</SelectContent></Select>;
 return <div className="max-w-6xl mx-auto px-3 md:px-6 py-5 pb-28 space-y-5">
 <header className="rounded-2xl border bg-gradient-to-br from-primary/15 via-card to-card p-5"><div className="flex flex-wrap justify-between gap-3 items-center"><div><h1 className="text-2xl font-bold">{t('media.title')}</h1><p className="text-sm text-muted-foreground">{tr('mediaHome')} · {tr('mediaNew')}</p></div><MediaPublishDialog kind={tab==='video'?'video':'image'}/></div>
 <form className="flex gap-2 mt-4" onSubmit={e=>{e.preventDefault();set('q',draft)}}><Input aria-label={t('media.searchPlaceholder')} placeholder={t('media.searchPlaceholder')} value={draft} onChange={e=>setDraft(e.target.value)}/><Button variant="secondary">{tr('mediaSearch')}</Button></form></header>
 <Tabs value={tab} onValueChange={v=>set('tab',v)}><TabsList className="flex w-full h-auto flex-wrap justify-start gap-1"><TabsTrigger value="home">{tr('mediaHome')}</TabsTrigger><TabsTrigger value="shorts">Shorts</TabsTrigger><TabsTrigger value="photo"><Camera className="h-4 w-4 mr-1"/>{t('media.photo')}</TabsTrigger><TabsTrigger value="video"><Video className="h-4 w-4 mr-1"/>{t('media.video')}</TabsTrigger><TabsTrigger value="music"><Music className="h-4 w-4 mr-1"/>{t('media.music')}</TabsTrigger></TabsList></Tabs>
 <div className="grid grid-cols-2 md:grid-cols-4 gap-2">{choose(tr('mediaCategory'),category,'category',cats.categories.map(c=>({value:c.slug,label:cats.getCategoryName(c)})))}{choose(tr('mediaCountry'),country,'country',mediaCountries(uiLanguage))}{choose(tr('mediaLanguage'),language||'all','language',mediaLanguages)}{choose(tr('all'),scope,'scope',[{value:'mine',label:tr('mediaMine')},{value:'history',label:tr('mediaHistory')},{value:'following',label:tr('mediaFollowing')}])}</div>
 <div className="flex flex-wrap gap-2">{[{value:'new',label:tr('mediaNew')},{value:'popular',label:tr('mediaPopular')},{value:'featured',label:tr('mediaFeatured')}].map(o=><Button key={o.value} variant={sort===o.value?'default':'outline'} onClick={()=>set('sort',o.value)}>{o.label}</Button>)}</div><div className="flex gap-3"><label className="text-xs text-muted-foreground">{tr('mediaAfter')}<Input type="date" aria-label={tr('mediaAfter')} value={after} onChange={e=>set('after',e.target.value)}/></label><label className="text-xs text-muted-foreground">{tr('mediaBefore')}<Input type="date" aria-label={tr('mediaBefore')} value={before} onChange={e=>set('before',e.target.value)}/></label></div><DataState loading={q.isPending||user.isPending} error={q.isError?'load':null} onRetry={()=>q.refetch()} empty={!q.data?.rows.length} emptyTitle={tr('mediaEmpty')} emptyDescription={tr('mediaEmptyHint')} action={<Button variant="outline" onClick={()=>setParams({tab})}>{tr('all')}</Button>}>
 <h2 className="font-semibold">{scope==='mine'?tr('mediaMine'):scope==='history'?tr('mediaHistory'):tr('mediaNew')} <span className="text-muted-foreground text-sm">({q.data?.count})</span></h2>
 <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">{q.data?.rows.map(item=><article key={item.id} className="rounded-xl border bg-card overflow-hidden"><Link to={`/media/${item.id}`} className="block aspect-video bg-muted relative" aria-label={item.title||tr('open')}>
 {effectiveMediaType(item)==='image'?<img src={item.url} alt={item.title||''} loading="lazy" className="w-full h-full object-cover" onError={e=>{e.currentTarget.style.display='none'}}/>:effectiveMediaType(item)==='video'?<><video src={item.url+'#t=0.1'} poster={item.cover_url||undefined} preload="metadata" muted playsInline className="w-full h-full object-cover"/><Play className="absolute inset-0 m-auto h-10 w-10 text-primary-foreground drop-shadow"/></>:<Music className="absolute inset-0 m-auto h-10 w-10 text-primary"/>}
 </Link><div className="p-3"><div className="flex justify-between items-start gap-1"><Link to={`/media/${item.id}`} className="font-medium text-sm line-clamp-2">{item.title||tr('open')}</Link><SaveButton type="media" id={item.id} title={item.title||''} link={`/media/${item.id}`}/></div><Link to={`/talent/${item.user_id}`} className="text-xs text-primary hover:underline">{item.profile?.name||tr('mediaArtist')}</Link><p className="text-xs text-muted-foreground mt-1">{new Date(item.created_at).toLocaleDateString()} · {item.category||effectiveMediaType(item)}{item.duration_seconds?` · ${Math.floor(item.duration_seconds/60)}:${String(item.duration_seconds%60).padStart(2,"0")}`:""}</p></div></article>)}</div>
 <div className="flex justify-center items-center gap-3"><Button variant="outline" disabled={page===0} onClick={()=>set('page',String(page-1))}>{tr('mediaPrevious')}</Button><span>{page+1}</span><Button variant="outline" disabled={(page+1)*12>=(q.data?.count||0)} onClick={()=>set('page',String(page+1))}>{tr('mediaNext')}</Button></div>
 </DataState>{scope==='mine'&&<MediaPlaylists userId={user.data}/>}<div className="flex flex-wrap gap-3 text-sm"><Link to="/music" className="text-primary">YAT Music</Link><Link to="/shorts" className="text-primary">Shorts</Link><Link to="/live" className="text-primary">YAT Live</Link><Link to="/work/cv" className="text-primary">YAT Work</Link></div>
 </div>;
}
