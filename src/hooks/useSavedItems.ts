import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export type SavedType = 'post' | 'talent' | 'event' | 'course' | 'job' | 'request' | 'media';
export interface SavedItem { id: string; item_type: SavedType; item_id: string; title: string | null; link: string | null; created_at: string; }

export const useSavedItems = () => {
  const qc = useQueryClient();
  const [userId, setUserId] = useState<string | null>(null);
  useEffect(() => { supabase.auth.getSession().then(({ data }) => setUserId(data.session?.user.id ?? null)); }, []);
  const q = useQuery({
    queryKey: ['saved-items', userId], enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase.from('saved_items').select('*').eq('user_id', userId!).order('created_at', { ascending: false });
      if (error) throw error; return (data ?? []) as SavedItem[];
    },
  });
  const items = q.data ?? [];
  const isSaved = (type: SavedType, id: string) => items.some(i => i.item_type === type && i.item_id === id);
  const toggle = async (type: SavedType, id: string, title: string, link: string) => {
    if (!userId) return false;
    const existing = items.find(i => i.item_type === type && i.item_id === id);
    const { error } = existing
      ? await supabase.from('saved_items').delete().eq('id', existing.id)
      : await supabase.from('saved_items').insert({ user_id: userId, item_type: type, item_id: id, title, link });
    await qc.invalidateQueries({ queryKey: ['saved-items', userId] });
    if (error) throw error;
    return !existing;
  };
  return { userId, items, loading: q.isLoading, isError: q.isError, isSaved, toggle };
};
