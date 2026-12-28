import React,{useState} from 'react';
import {useMutation} from '@tanstack/react-query';
import {supabase} from '@/integrations/supabase/client';
import {useConnectedT} from '@/i18n/connected';
import {Button} from '@/components/ui/button';
import {Textarea} from '@/components/ui/textarea';
import {Dialog,DialogContent,DialogHeader,DialogTitle,DialogTrigger} from '@/components/ui/dialog';
import {toast} from 'sonner';
export default function MediaReportDialog({id,owner,title}:{id:string;owner:string;title:string}){const tr=useConnectedT(),[open,setOpen]=useState(false),[reason,setReason]=useState(''),[confirm,setConfirm]=useState(false);const m=useMutation({mutationFn:async()=>{const {data:{user}}=await supabase.auth.getUser();if(!user)throw Error(tr('signIn'));const {error}=await supabase.from('moderation_reports').insert({content_type:'media',content_id:id,reported_user_id:owner,reporter_user_id:user.id,source:'user',reason:reason.trim(),content_excerpt:title});if(error)throw error},onSuccess:()=>{setOpen(false);setReason('');setConfirm(false);toast.success(tr('confirm'))},onError:()=>toast.error(tr('error'))});return <Dialog open={open} onOpenChange={setOpen}><DialogTrigger asChild><Button variant="ghost">{tr('mediaReport')}</Button></DialogTrigger><DialogContent><DialogHeader><DialogTitle>{tr('mediaReport')}</DialogTitle></DialogHeader><Textarea aria-label={tr('mediaReason')} maxLength={2000} value={reason} onChange={e=>{setReason(e.target.value);setConfirm(false)}}/><Button disabled={!reason.trim()||m.isPending} onClick={()=>confirm?m.mutate():setConfirm(true)}>{tr(confirm?'mediaReportConfirm':'mediaPreview')}</Button></DialogContent></Dialog>}
