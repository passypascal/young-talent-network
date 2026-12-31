import React from 'react';
import {useQuery} from '@tanstack/react-query';
import {supabase} from '@/integrations/supabase/client';
import {useConnectedT} from '@/i18n/connected';
import {Button} from '@/components/ui/button';
export default function TrackDownload({track}:{track:any}){const tr=useConnectedT();const q=useQuery({queryKey:['music-download',track.id,track.download_allowed],enabled:!!track.download_allowed,queryFn:async()=>{if(track.storage_path){const {data,error}=await supabase.storage.from('media-private').createSignedUrl(track.storage_path,60,{download:track.title+'.'+track.storage_path.split('.').pop()});if(error)throw error;return data.signedUrl;}const marker='/storage/v1/object/public/profile-files/';if(track.audio_url.includes(marker))return track.audio_url+'?download='+encodeURIComponent(track.title);throw Error('unavailable')},staleTime:30000,refetchInterval:45000});if(!track.download_allowed)return null;return q.data?<Button variant="outline" asChild><a href={q.data}>{tr('mediaDownload')}</a></Button>:<Button variant="outline" disabled={!q.isError} onClick={()=>q.refetch()}>{tr('mediaDownload')}</Button>}
