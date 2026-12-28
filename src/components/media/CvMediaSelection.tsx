import React,{useState} from 'react';
import {Link} from 'react-router-dom';
import {useQuery,useMutation,useQueryClient} from '@tanstack/react-query';
import {supabase} from '@/integrations/supabase/client';
import {useConnectedT} from '@/i18n/connected';
import DataState from '@/components/DataState';
import {Button} from '@/components/ui/button';
import {Select,SelectContent,SelectItem,SelectTrigger,SelectValue} from '@/components/ui/select';
import {toast} from 'sonner';
export default function CvMediaSelection({userId}:{userId:string}){
 const tr=useConnectedT(),qc=useQueryClient();const [resume,setResume]=useState(''),[selected,setSelected]=useState<string[]>([]),[confirm,setConfirm]=useState(false);
 const q=useQuery({queryKey:['cv-media-selection',userId],queryFn:async()=>{const [media,resumes]=await Promise.all([supabase.from('talent_media').select('id,title').eq('user_id',userId).eq('visibility','public').order('created_at',{ascending:false}).limit(100),supabase.from('talent_resumes').select('id,title,media_ids').eq('user_id',userId).order('created_at',{ascending:false}).limit(100)]);if(media.error)throw media.error;if(resumes.error)throw resumes.error;return {media:media.data,resumes:resumes.data}}});
 const save=useMutation({mutationFn:async()=>{const {error}=await supabase.from('talent_resumes').update({media_ids:selected}).eq('id',resume).eq('user_id',userId);if(error)throw error},onSuccess:()=>{setConfirm(false);qc.invalidateQueries({queryKey:['cv-media-selection']});toast.success(tr('mediaPublished'))},onError:()=>toast.error(tr('error'))});
 return <section className="rounded-xl border p-4 space-y-3"><h2 className="font-semibold">YAT Media · CV</h2><DataState loading={q.isPending} error={q.isError?'error':null} onRetry={()=>q.refetch()} empty={!q.data?.resumes.length} emptyTitle={tr('mediaEmpty')} action={<Button asChild variant="outline"><Link to="/profile">CV</Link></Button>}>
 <Select value={resume} onValueChange={v=>{setResume(v);setSelected(q.data?.resumes.find(r=>r.id===v)?.media_ids||[]);setConfirm(false)}}><SelectTrigger aria-label="CV"><SelectValue placeholder="CV"/></SelectTrigger><SelectContent>{q.data?.resumes.map(r=><SelectItem value={r.id} key={r.id}>{r.title}</SelectItem>)}</SelectContent></Select>
 {resume&&<><p className="text-xs text-muted-foreground">{tr('mediaPublic')} · {tr('mediaMine')}</p>{q.data?.media.map(m=><label key={m.id} className="flex items-center gap-2 text-sm"><input type="checkbox" checked={selected.includes(m.id)} onChange={e=>{setConfirm(false);setSelected(s=>e.target.checked?[...s,m.id]:s.filter(id=>id!==m.id))}}/>{m.title}<Link className="text-primary" to={`/media/${m.id}`}>↗</Link></label>)}<Button disabled={save.isPending} onClick={()=>confirm?save.mutate():setConfirm(true)}>{tr(confirm?'confirm':'mediaPreview')}</Button></>}
 </DataState></section>;
}
