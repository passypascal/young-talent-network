import React, { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { useConnectedT } from '@/i18n/connected';
import { useConnectedT3 } from '@/i18n/connected3';

const TYPES: { type: string; key: string }[] = [
  { type: 'connection', key: 'connections' }, { type: 'community', key: 'communities' }, { type: 'event', key: 'events' },
  { type: 'course', key: 'courses' }, { type: 'opportunity', key: 'opportunities' }, { type: 'like', key: 'reactions' }, { type: 'comment', key: 'reactions' },
];

const NotificationPreferences: React.FC<{ userId: string }> = ({ userId }) => {
  const tr = useConnectedT(); const t3 = useConnectedT3();
  const qc = useQueryClient();
  const q = useQuery({
    queryKey: ['notif-prefs', userId],
    queryFn: async () => (await supabase.from('notification_preferences').select('muted_types').eq('user_id', userId).maybeSingle()).data?.muted_types ?? [],
  });
  const [muted, setMuted] = useState<string[]>([]);
  useEffect(() => { if (q.data) setMuted(q.data); }, [q.data]);

  const toggle = async (types: string[], on: boolean) => {
    const next = on ? muted.filter(m => !types.includes(m)) : Array.from(new Set([...muted, ...types]));
    setMuted(next);
    const { error } = await supabase.from('notification_preferences').upsert({ user_id: userId, muted_types: next, updated_at: new Date().toISOString() });
    if (error) { toast.error(t3('error')); setMuted(muted); return; }
    qc.invalidateQueries({ queryKey: ['notif-prefs', userId] }); toast.success(t3('prefsSaved'));
  };

  const groups = Array.from(new Set(TYPES.map(t => t.key))).map(key => ({ key, types: TYPES.filter(t => t.key === key).map(t => t.type) }));
  return (
    <section aria-labelledby="np-title" className="space-y-3">
      <h2 id="np-title" className="font-semibold">{t3('prefs')}</h2>
      <p className="text-sm text-muted-foreground">{t3('prefsSub')}</p>
      <ul className="divide-y divide-border rounded-md border border-border">
        {groups.map(g => {
          const on = !g.types.every(t => muted.includes(t));
          return (
            <li key={g.key} className="flex items-center justify-between p-3">
              <Label htmlFor={`np-${g.key}`}>{tr(g.key)}</Label>
              <Switch id={`np-${g.key}`} checked={on} disabled={q.isLoading} onCheckedChange={v => toggle(g.types, v)} />
            </li>
          );
        })}
      </ul>
    </section>
  );
};
export default NotificationPreferences;
