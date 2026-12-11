import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export function useStaffPermissions() {
  const [userId, setUserId] = useState<string | null>(null);
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setUserId(data.session?.user.id ?? null));
    const { data } = supabase.auth.onAuthStateChange((_event, session) => setUserId(session?.user.id ?? null));
    return () => data.subscription.unsubscribe();
  }, []);
  const roles = useQuery({
    queryKey: ['staff-permissions', userId], enabled: !!userId,
    queryFn: async () => {
      if (!userId) return [];
      const { data, error } = await supabase.from('user_roles').select('role').eq('user_id', userId);
      if (error) throw error;
      return (data ?? []).map(r => r.role);
    },
  });
  const isSuperAdmin = roles.data?.includes('super_admin') ?? false;
  const isAdmin = isSuperAdmin || (roles.data?.includes('admin') ?? false);
  return { userId, isSuperAdmin, isAdmin, canModerate: isAdmin || (roles.data?.includes('moderator') ?? false), loading: roles.isLoading };
}
