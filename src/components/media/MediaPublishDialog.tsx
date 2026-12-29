import React, {useEffect,useState} from 'react';
import {useMutation,useQueryClient} from '@tanstack/react-query';
import {supabase} from '@/integrations/supabase/client';
import {useConnectedT} from '@/i18n/connected';
import {useYatCategories} from '@/hooks/useYatCategories';
import {validateMediaFile,canChangeMediaVisibility} from '@/lib/mediaLibrary';
import {Button} from '@/components/ui/button';
import {Input} from '@/components/ui/input';
import {Label} from '@/components/ui/label';
import {Textarea} from '@/components/ui/textarea';
import {Dialog,DialogContent,DialogHeader,DialogTitle,DialogTrigger} from '@/components/ui/dialog';
import {Select,SelectContent,SelectItem,SelectTrigger,SelectValue} from '@/components/ui/select';
import {mediaCountries,mediaLanguages} from '@/lib/mediaInternational';
import {useLanguage} from '@/i18n/LanguageContext';
import {toast} from 'sonner';
export default function MediaPublishDialog({kind='image',short=false,row,onDone,albums=[]}: {kind?:string;short?:boolean;row?:any;onDone?:()=>void;albums?:any[]}) {
 const {language}=useLanguage();const tr=useConnectedT(),qc=useQueryClient(); const cats=useYatCategories();
 const [open,setOpen]=useState(false),[file,setFile]=useState<File|null>(null),[cover,setCover]=useState<File|null>(null),[subtitles,setSubtitles]=useState<File|null>(null),[preview,setPreview]=useState(''),[confirm,setConfirm]=useState(false),[progress,setProgress]=useState(0),[error,setError]=useState(''),[rights,setRights]=useState(false);
 const [form,setForm]=useState({title:row?.title||'',description:row?.description||'',category:row?.category||'',subcategory_id:row?.subcategory_id||'',country:row?.country||'',language:row?.language||'',tags:row?.tags?.join(', ')||'',credits:row?.credits||'',visibility:row?.visibility||'public',artist_name:row?.artist_name||'',album_id:row?.album_id||'none',download_allowed:row?.download_allowed||false,origin:row?.origin||'human',style:row?.style||''});
 const change=(key:string,value:any)=>{setForm(f=>({...f,[key]:value}));setConfirm(false)};
 useEffect(()=>{if(!file){setPreview('');return} const url=URL.createObjectURL(file);setPreview(url);return()=>URL.revokeObjectURL(url)},[file]);
 const upload=async(f:File,uid:string,bucket:string)=>{
  const path=`${uid}/media/${crypto.randomUUID()}.${f.name.split('.').pop()?.toLowerCase()}`;
  const {data:{session}}=await supabase.auth.getSession();if(!session)throw Error(tr('signIn'));
  await new Promise<void>((resolve,reject)=>{const xhr=new XMLHttpRequest();xhr.open('POST',`${import.meta.env.VITE_SUPABASE_URL}/storage/v1/object/${bucket}/${path}`);xhr.setRequestHeader('Authorization',`Bearer ${session.access_token}`);xhr.setRequestHeader('apikey',import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY);xhr.setRequestHeader('Content-Type',f.type==='audio/x-wav'?'audio/wav':f.type||'text/vtt');xhr.timeout=180000;xhr.upload.onprogress=e=>e.lengthComputable&&setProgress(Math.round(e.loaded/e.total*95));xhr.onerror=xhr.ontimeout=()=>reject(Error(tr('mediaUploadError')));xhr.onload=()=>xhr.status>=200&&xhr.status<300?resolve():reject(Error(tr('mediaUploadError')));xhr.send(f)});
  return {path,url:bucket==='profile-files'?supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl:'private://'+path};
 };
 const mutation=useMutation({mutationFn:async()=>{
  const {data:{user}}=await supabase.auth.getUser();if(!user)throw Error(tr('signIn'));
  if(!row&&!file)throw Error(tr('mediaFile'));if(!form.title.trim())throw Error(tr('name'));if(file){const e=validateMediaFile(file,kind);if(e)throw Error(tr(e))}if(cover){const e=validateMediaFile(cover,'image');if(e)throw Error(tr(e))}if(subtitles&&(!subtitles.name.toLowerCase().endsWith('.vtt')||subtitles.size>1024*1024))throw Error(tr('mediaFormatError'));
  if(row&&!file&&!canChangeMediaVisibility(row,form.visibility))throw Error(tr('mediaLegacyPrivacy'));
  let duration:number|null=null;
  if(file&&kind!=='image'){duration=await new Promise<number|null>(resolve=>{const a=document.createElement(kind==='audio'?'audio':'video');const url=URL.createObjectURL(file);const finish=(v:number|null)=>{clearTimeout(timer);URL.revokeObjectURL(url);a.removeAttribute('src');a.load();resolve(v)};const timer=setTimeout(()=>finish(null),10000);a.onloadedmetadata=()=>finish(Number.isFinite(a.duration)?Math.round(a.duration):null);a.onerror=()=>finish(null);a.src=url});if(kind==='audio'&&(duration===null||duration>900))throw Error(tr('mediaDurationError'));}
  const bucket='media-private';const paths:string[]=[];
  try{
   const media=file?await upload(file,user.id,bucket):null;if(media)paths.push(media.path);
   const art=cover?await upload(cover,user.id,bucket):null;if(art)paths.push(art.path);
   const sub=subtitles?await upload(subtitles,user.id,bucket):null;if(sub)paths.push(sub.path);
   const payload:any={title:form.title.trim(),description:form.description.trim()||null,country:form.country||null,language:form.language||null,tags:form.tags.split(',').map(t=>t.trim()).filter(Boolean),credits:form.credits||null,visibility:form.visibility};
   if(duration!==null)payload.duration_seconds=duration;
   if(media){payload[kind==='audio'?'audio_url':'url']=media.url;payload.storage_path=bucket==='media-private'?media.path:null;}
   if(art){payload.cover_url=art.url;payload.cover_path=bucket==='media-private'?art.path:null;}
   if(kind==='audio'){Object.assign(payload,{artist_name:form.artist_name||null,genre:form.category||null,album_id:form.album_id==='none'?null:form.album_id,download_allowed:form.download_allowed,origin:form.origin,style:form.style||null});}
   else {Object.assign(payload,{category:form.category||null,subcategory_id:form.subcategory_id||null,is_short:row?.is_short??short});if(sub){payload.subtitle_path=bucket==='media-private'?sub.path:null;payload.subtitle_url=null;}payload.media_type=kind;}
   const table=kind==='audio'?'music_tracks':'talent_media';
   const result=row?await supabase.from(table).update(payload).eq('id',row.id).eq('user_id',user.id):await supabase.from(table).insert({...payload,user_id:user.id});if(result.error)throw result.error;
   setProgress(100);await Promise.all(['media-library','media-detail','music-library','music-tracks','talent-dashboard','work'].map(key=>qc.invalidateQueries({queryKey:[key]})));
  }catch(e){if(paths.length)await supabase.storage.from(bucket).remove(paths);throw e}
 },onSuccess:()=>{toast.success(tr('mediaPublished'));setOpen(false);setFile(null);setCover(null);setSubtitles(null);setRights(false);setProgress(0);if(!row)setForm({title:'',description:'',category:'',subcategory_id:'',country:'',language:'',tags:'',credits:'',visibility:'public',artist_name:'',album_id:'none',download_allowed:false,origin:'human',style:''});setConfirm(false);onDone?.()},onError:(e:any)=>setError(e.message||tr('mediaUploadError'))});
 const select=(key:string,label:string,options:{value:string;label:string}[])=> <div><Label>{label}</Label><Select value={form[key]||'none'} onValueChange={v=>change(key,v==='none'?'':v)}><SelectTrigger aria-label={label}><SelectValue/></SelectTrigger><SelectContent><SelectItem value="none">—</SelectItem>{options.map(o=><SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}</SelectContent></Select></div>;
 return <Dialog open={open} onOpenChange={o=>{if(!mutation.isPending){setOpen(o);if(!o){setConfirm(false);setFile(null);setCover(null);setSubtitles(null);setRights(false);setError('')}}}}><DialogTrigger asChild><Button variant={row?'outline':'default'}>{tr(row?'mediaEdit':'mediaPublish')}</Button></DialogTrigger><DialogContent className="max-h-[90dvh] overflow-y-auto"><DialogHeader><DialogTitle>{tr(confirm?'mediaPreview':row?'mediaEdit':'mediaPublish')}</DialogTitle></DialogHeader>
 <div className="space-y-3">
 {!confirm&&<><Label htmlFor="media-title">{tr('name')}</Label><Input id="media-title" value={form.title} onChange={e=>change('title',e.target.value)} maxLength={200}/><Label htmlFor="media-description">{tr('description')}</Label><Textarea id="media-description" value={form.description} onChange={e=>change('description',e.target.value)}/>
 <Label htmlFor="media-file">{tr('mediaFile')}</Label><Input id="media-file" type="file" accept={kind==='image'?'image/jpeg,image/png,image/webp':kind==='audio'?'audio/*':'video/mp4,video/webm,video/quicktime'} onChange={e=>{setFile(e.target.files?.[0]||null);setError('')}}/>
 <p className="text-xs text-muted-foreground">{tr('mediaSizeError')}</p>
 <Label htmlFor="media-cover">{tr('mediaCover')}</Label><Input id="media-cover" type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>setCover(e.target.files?.[0]||null)}/>
 {kind==='video'&&<><Label htmlFor="media-subtitles">{tr('mediaSubtitles')}</Label><Input id="media-subtitles" type="file" accept=".vtt" onChange={e=>setSubtitles(e.target.files?.[0]||null)}/></>}
 <div className="grid grid-cols-2 gap-3">{select('category',tr('mediaCategory'),cats.categories.map(c=>({value:c.slug,label:cats.getCategoryName(c)})))}{select('country',tr('mediaCountry'),mediaCountries(language))}</div>
 {select('subcategory_id',tr('mediaCategory')+' /',cats.getSubcategoriesFor(cats.categories.find(c=>c.slug===form.category)?.id||'').map(c=>({value:c.id,label:cats.getSubcategoryName(c)})))}
 {select('language',tr('mediaLanguage'),mediaLanguages)}
 <Label htmlFor="media-tags">{tr('mediaTags')}</Label><Input id="media-tags" value={form.tags} onChange={e=>change('tags',e.target.value)}/><Label htmlFor="media-credits">{tr('mediaCredits')}</Label><Textarea id="media-credits" value={form.credits} onChange={e=>change('credits',e.target.value)}/>
 {select('visibility',tr('mediaVisibility'),['public','private','followers'].map(v=>({value:v,label:tr({public:'mediaPublic',private:'mediaPrivate',followers:'mediaFollowers'}[v])})))}
 {kind==='audio'&&<>{select('origin','IA / Human',[{value:'human',label:'Human'},{value:'ai',label:'IA'}])}<Label htmlFor="media-style">Style</Label><Input id="media-style" value={form.style} onChange={e=>change('style',e.target.value)}/><Label htmlFor="media-artist">{tr('mediaArtist')}</Label><Input id="media-artist" value={form.artist_name} onChange={e=>change('artist_name',e.target.value)}/>{albums.length>0&&select('album_id','Album',albums.map(a=>({value:a.id,label:a.title})))}<label className="flex gap-2 text-sm"><input type="checkbox" checked={form.download_allowed} onChange={e=>change('download_allowed',e.target.checked)}/>{tr('mediaDownload')}</label></>}
 <label className="flex gap-2 text-sm"><input type="checkbox" checked={rights} onChange={e=>setRights(e.target.checked)}/>{tr('mediaRights')}</label></>}
 {confirm&&<><h3 className="font-semibold">{form.title}</h3><p>{form.description}</p><p className="text-sm text-muted-foreground">{tr('mediaVisibility')}: {tr({public:'mediaPublic',private:'mediaPrivate',followers:'mediaFollowers'}[form.visibility])}</p></>}
 {(preview||row?.url||row?.audio_url)&& (kind==='image'?<img src={preview||row.url} alt={form.title} className="max-h-56 mx-auto rounded"/>:kind==='audio'?<audio controls src={preview||row.audio_url} className="w-full"/>:<video controls playsInline src={preview||row.url} className="w-full max-h-64"/>)}
 {error&&<p role="alert" className="text-sm text-destructive">{error}</p>}{mutation.isPending&&<div role="status"><progress max={100} value={progress} className="w-full"/>{progress}%</div>}
 <Button className="w-full" disabled={mutation.isPending||(!row&&!file)||!form.title.trim()||!rights} onClick={()=>{setError('');if(confirm)mutation.mutate();else{const e=file&&validateMediaFile(file,kind);if(e)setError(tr(e));else setConfirm(true)}}}>{tr(confirm?'mediaConfirm':'mediaPreview')}</Button>{confirm&&!mutation.isPending&&<Button variant="outline" onClick={()=>setConfirm(false)}>{tr('cancel')}</Button>}
 </div></DialogContent></Dialog>;
}
