import React, {useState} from 'react';
import { Link } from 'react-router-dom';
import { useConnectedT } from '@/i18n/connected';
import { Button } from '@/components/ui/button';
import { useMusicPlayer } from '@/contexts/MusicPlayerContext';
import { Play, Pause, SkipBack, SkipForward, Music as MusicIcon, Sparkles, Mic2, Repeat, Shuffle, ListMusic } from 'lucide-react';
import { Slider } from '@/components/ui/slider';

const fmt = (s: number) => {
  if (!s || !isFinite(s)) return '0:00';
  const m = Math.floor(s / 60);
  const r = Math.floor(s % 60);
  return `${m}:${r.toString().padStart(2, '0')}`;
};

const FloatingPlayer: React.FC = () => {
  const { current, isPlaying, toggle, next, prev, progress, duration, seek, volume, setVolume, repeat, setRepeat, shuffle, setShuffle, queue, error } = useMusicPlayer();
  const tr = useConnectedT(); const [showQueue,setShowQueue]=useState(false);
  if (!current) return null;

  return (
    <div className="fixed bottom-14 md:bottom-0 left-0 right-0 z-40 bg-card/95 backdrop-blur border-t border-border shadow-lg">
      <div className="max-w-[1400px] mx-auto flex items-center flex-wrap md:flex-nowrap gap-2 px-3 py-2">
        <div className="h-10 w-10 rounded bg-muted overflow-hidden shrink-0 flex items-center justify-center">
          {current.cover_url ? (
            <img src={current.cover_url} alt="" className="h-full w-full object-cover" />
          ) : (
            <MusicIcon className="h-5 w-5 text-muted-foreground" />
          )}
        </div>
        <div className="flex-1 min-w-[100px]">
          <div className="flex items-center gap-1.5">
            <Link to={`/talent/${current.user_id}`} className="text-sm font-medium truncate">{current.title}</Link>
            {current.origin === 'ai' ? (
              <Sparkles className="h-3 w-3 text-purple-500 shrink-0" />
            ) : (
              <Mic2 className="h-3 w-3 text-emerald-500 shrink-0" />
            )}
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] text-muted-foreground tabular-nums w-8 text-right">{fmt(progress)}</span>
            <Slider
              aria-label={tr("mediaPlay")}
              value={[progress]}
              max={duration || 1}
              step={1}
              onValueChange={(v) => seek(v[0])}
              className="flex-1"
            />
            <span className="text-[10px] text-muted-foreground tabular-nums w-8">{fmt(duration)}</span>
          </div>
        </div>
        <div className="flex w-16 md:w-20"><Slider aria-label={tr('mediaVolume')} value={[volume]} max={1} step={0.05} onValueChange={v=>setVolume(v[0])}/></div>
        <button aria-label={tr('mediaRepeat')} aria-pressed={repeat} onClick={()=>setRepeat(!repeat)} className={repeat?'text-primary':'text-muted-foreground'}><Repeat className="h-4 w-4"/></button>
        <button aria-label={tr('mediaShuffle')} aria-pressed={shuffle} onClick={()=>setShuffle(!shuffle)} className={shuffle?'text-primary':'text-muted-foreground'}><Shuffle className="h-4 w-4"/></button>
        <button aria-label={tr('mediaQueue')} aria-expanded={showQueue} onClick={()=>setShowQueue(!showQueue)}><ListMusic className="h-4 w-4"/></button>
        <div className="flex items-center gap-1 shrink-0">
          <button aria-label={tr("mediaPrevious")} onClick={prev} className="p-2.5 hover:bg-muted rounded-full"><SkipBack className="h-4 w-4" /></button>
          <button aria-label={tr(isPlaying ? "mediaPause" : "mediaPlay")} onClick={toggle} className="p-2 bg-primary text-primary-foreground hover:opacity-90 rounded-full">
            {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
          </button>
          <button aria-label={tr("mediaNext")} onClick={next} className="p-2.5 hover:bg-muted rounded-full"><SkipForward className="h-4 w-4" /></button>
        </div>
      </div>
      {error&&<p role="alert" className="px-3 pb-2 text-xs text-destructive">{tr('mediaPlayerError')}</p>}
      {showQueue&&<div className="border-t max-h-40 overflow-y-auto px-3 py-2"><h2 className="text-sm font-semibold">{tr('mediaQueue')}</h2>{queue.map(t=><p key={t.id} className="text-sm py-1">{t.title}</p>)}</div>}
    </div>
  );
};

export default FloatingPlayer;
