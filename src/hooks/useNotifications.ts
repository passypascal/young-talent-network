import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export interface AppNotification {
  id: string; user_id: string; type: string; title: string;
  message: string | null; link: string | null; read: boolean; created_at: string;
}

/** Shared notification center data: one query + one realtime channel per user. */
export const useNotifications = () => {
  const qc = useQueryClient();
  const [userId, setUserId] = useState<string | null>(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setUserId(data.session?.user.id ?? null));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setUserId(s?.user.id ?? null));
    return () => sub.subscription.unsubscribe();
  }, []);

  const query = useQuery({
    queryKey: ['notifications', userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase.from('notifications').select('*')
        .eq('user_id', userId!).order('created_at', { ascending: false }).limit(100);
      if (error) throw error;
      return (data ?? []) as AppNotification[];
    },
  });

  useEffect(() => {
    if (!userId) return;
    const ch = supabase.channel(`notif-${userId}-${Math.random().toString(36).slice(2)}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'notifications', filter: `user_id=eq.${userId}` },
        () => qc.invalidateQueries({ queryKey: ['notifications', userId] }))
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [userId, qc]);

  const refresh = () => qc.invalidateQueries({ queryKey: ['notifications', userId] });
  const markRead = async (id: string) => { await supabase.from('notifications').update({ read: true }).eq('id', id); refresh(); };
  const markAllRead = async () => {
    if (!userId) return;
    await supabase.from('notifications').update({ read: true }).eq('user_id', userId).eq('read', false); refresh();
  };
  const remove = async (id: string) => { await supabase.from('notifications').delete().eq('id', id); refresh(); };

  const items = query.data ?? [];
  return { userId, items, loading: query.isLoading, isError: query.isError, retry: () => query.refetch(), unreadCount: items.filter(n => !n.read).length, markRead, markAllRead, remove };
};
