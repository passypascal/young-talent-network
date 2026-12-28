import React,{createContext,useContext,useEffect,useRef,useState,useCallback} from 'react';
import {supabase} from '@/integrations/supabase/client';
export interface MusicTrack { id:string;user_id:string;title:string;audio_url:string;cover_url:string|null;duration_seconds:number|null;genre:string|null;style:string|null;origin:'ai'|'human';album_id?:string|null;artist_name?:string|null;source?:'legacy';plays_count?:number; }
interface PlayerCtx {current:MusicTrack|null;queue:MusicTrack[];isPlaying:boolean;progress:number;duration:number;volume:number;repeat:boolean;shuffle:boolean;error:boolean;playTrack:(track:MusicTrack,queue?:MusicTrack[])=>void;toggle:()=>void;next:()=>void;prev:()=>void;seek:(s:number)=>void;enqueue:(track:MusicTrack)=>void;setVolume:(v:number)=>void;setRepeat:(v:boolean)=>void;setShuffle:(v:boolean)=>void;}
const Ctx=createContext<PlayerCtx|null>(null);
export const MusicPlayerProvider:React.FC<{children:React.ReactNode}>=({children})=>{
 const audio=useRef<HTMLAudioElement|null>(null),currentRef=useRef<MusicTrack|null>(null),listened=useRef(0),lastTime=useRef(0),nextRef=useRef<()=>void>();
 const [current,setCurrent]=useState<MusicTrack|null>(null),[queue,setQueue]=useState<MusicTrack[]>([]),[index,setIndex]=useState(0),[isPlaying,setPlaying]=useState(false),[progress,setProgress]=useState(0),[duration,setDuration]=useState(0),[volume,setVolume]=useState(1),[repeat,setRepeat]=useState(false),[shuffle,setShuffle]=useState(false),[error,setError]=useState(false);
 const record=useCallback(async()=>{const track=currentRef.current,seconds=listened.current;listened.current=0;if(!track||track.source==='legacy'||seconds<3)return;const {data:{user}}=await supabase.auth.getUser();const {error}=await supabase.from('music_plays').insert({user_id:user?.id??null,track_id:track.id,listened_seconds:Math.round(seconds)});if(error)setError(true)},[]);
 useEffect(()=>{const a=new Audio();audio.current=a;a.preload='metadata';const time=()=>{const delta=a.currentTime-lastTime.current;if(!a.paused&&delta>0&&delta<2)listened.current+=delta;lastTime.current=a.currentTime;setProgress(a.currentTime)};const loaded=()=>setDuration(Number.isFinite(a.duration)?a.duration:0);const play=()=>{setPlaying(true);setError(false)};const pause=()=>setPlaying(false);const failure=()=>{setError(true);setPlaying(false)};const end=()=>{void record();nextRef.current?.()};const hidden=()=>{if(document.hidden)a.pause()};const other=()=>a.pause();
 a.addEventListener('timeupdate',time);a.addEventListener('loadedmetadata',loaded);a.addEventListener('play',play);a.addEventListener('pause',pause);a.addEventListener('error',failure);a.addEventListener('ended',end);window.addEventListener('yat-video-play',other);document.addEventListener('visibilitychange',hidden);
 return()=>{void record();a.pause();a.removeAttribute('src');a.load();window.removeEventListener('yat-video-play',other);document.removeEventListener('visibilitychange',hidden)};
 },[record]);
 useEffect(()=>{if(audio.current)audio.current.volume=volume},[volume]);
 const load=(track:MusicTrack)=>{const a=audio.current;if(!a)return;void record();currentRef.current=track;lastTime.current=0;setCurrent(track);setProgress(0);setDuration(0);setError(false);a.src=track.audio_url;a.play().catch(()=>{setPlaying(false);setError(true)})};
 const playTrack:PlayerCtx['playTrack']=(track,q)=>{const items=q?.length?q:[track];setQueue(items);setIndex(Math.max(0,items.findIndex(t=>t.id===track.id)));load(track)};
 const toggle=()=>{const a=audio.current;if(!a||!current)return;if(a.paused)a.play().catch(()=>setError(true));else a.pause()};
 const next=()=>{if(repeat&&current){load(current);return}const n=shuffle&&queue.length>1?(index+1+Math.floor(Math.random()*(queue.length-1)))%queue.length:index+1;if(n<queue.length){setIndex(n);load(queue[n])}else{audio.current?.pause();setPlaying(false)}};nextRef.current=next;
 const prev=()=>{if(index>0){setIndex(index-1);load(queue[index-1])}else if(audio.current)audio.current.currentTime=0};
 const seek=(s:number)=>{if(audio.current&&Number.isFinite(s)){audio.current.currentTime=Math.max(0,Math.min(s,duration));lastTime.current=audio.current.currentTime}};
 return <Ctx.Provider value={{current,queue,isPlaying,progress,duration,volume,repeat,shuffle,error,playTrack,toggle,next,prev,seek,enqueue:t=>setQueue(q=>q.some(x=>x.id===t.id)?q:[...q,t]),setVolume,setRepeat,setShuffle}}>{children}</Ctx.Provider>;
};
export const useMusicPlayer=()=>{const value=useContext(Ctx);if(!value)throw Error('useMusicPlayer must be used within MusicPlayerProvider');return value};
