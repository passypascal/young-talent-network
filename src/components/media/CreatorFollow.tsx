import React from 'react';
import {useQuery,useMutation,useQueryClient} from '@tanstack/react-query';
import {supabase} from '@/integrations/supabase/client';
import {useConnectedT} from '@/i18n/connected';
import {Button} from '@/components/ui/button';
import {toast} from 'sonner';
export default function CreatorFollow({creatorId,userId}:{creatorId:string;userId?:string|null}){
 const tr=useConnectedT(),qc=useQueryClient();const q=useQuery({queryKey:['creator-follow',creatorId,userId],enabled:!!userId&&creatorId!==userId,queryFn:async()=>{const {data,error}=await supabase.from('media_follows').select('creator_id').eq('user_id',userId!).eq('creator_id',creatorId).maybeSingle();if(error)throw error;return data}});
 const m=useMutation({mutationFn:async()=>{if(!userId)throw Error(tr('signIn'));const res=q.data?await supabase.from('media_follows').delete().eq('user_id',userId).eq('creator_id',creatorId):await supabase.from('media_follows').insert({user_id:userId,creator_id:creatorId});if(res.error)throw res.error},onSuccess:()=>{qc.invalidateQueries({queryKey:['creator-follow']});qc.invalidateQueries({queryKey:['media-library']})},onError:()=>toast.error(tr('error'))});
 if(userId===creatorId)return null;return <Button variant="outline" disabled={m.isPending||q.isError} aria-pressed={!!q.data} onClick={()=>userId?m.mutate():toast.info(tr('signIn'))}>{tr(q.data?'mediaUnfollow':'mediaFollow')}</Button>;
}
