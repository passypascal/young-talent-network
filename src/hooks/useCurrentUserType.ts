import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';

export function useCurrentUserType() {
  const [userType, setUserType] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    const load = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!active) return;
      if (!user) {
        setUserType(null);
        setLoading(false);
        return;
      }
      const { data } = await supabase.from('profiles').select('user_type').eq('id', user.id).maybeSingle();
      if (!active) return;
      setUserType(data?.user_type ?? null);
      setLoading(false);
    };

    void load();
    const { data: { subscription } } = supabase.auth.onAuthStateChange(() => {
      if (active) {
        setLoading(true);
        void load();
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  return { userType, loading };
}
