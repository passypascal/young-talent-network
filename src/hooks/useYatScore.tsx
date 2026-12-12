import { useEffect, useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';

export interface YatScoreBreakdownItem { score: number; max: number; label: string; value: string }
export interface YatScoreTip { tip: string; gain: number; action_link?: string }
export interface YatScoreData {
  yat_score: number;
  profile_completion: number;
  breakdown: Record<string, YatScoreBreakdownItem>;
  strengths: string[];
  improvements: string[];
  tips: YatScoreTip[];
  summary: string;
  suggested_token_price: number;
}

export function useYatScore(userId?: string) {
  const [data, setData] = useState<YatScoreData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [requiresAuth, setRequiresAuth] = useState(false);

  const fetchScore = useCallback(async () => {
    setLoading(true);
    setError(null);
    setRequiresAuth(false);
    try {
      const { data: userData, error: userError } = await supabase.auth.getUser();
      if (userError) throw userError;
      if (!userData.user) {
        setData(null);
        setRequiresAuth(true);
        return;
      }
      const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
      if (sessionError) throw sessionError;
      const accessToken = sessionData.session?.access_token;
      if (!accessToken) {
        setData(null);
        setRequiresAuth(true);
        return;
      }

      const path = userId ? `yat-score?user_id=${encodeURIComponent(userId)}` : 'yat-score';
      const { data: response, error: invokeError } = await supabase.functions.invoke(path, { headers: { Authorization: `Bearer ${accessToken}` } });
      if (invokeError) throw invokeError;
      if (response?.error) throw new Error(response.error);
      if (!response || typeof response.yat_score !== 'number' || typeof response.profile_completion !== 'number' || !response.breakdown || !Array.isArray(response.strengths) || !Array.isArray(response.improvements) || !Array.isArray(response.tips)) {
        throw new Error('Invalid YAT Score response');
      }
      setData(response as YatScoreData);
    } catch (fetchError) {
      setData(null);
      setError(fetchError instanceof Error ? fetchError.message : 'YAT Score unavailable');
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => { void fetchScore(); }, [fetchScore]);
  return { data, loading, error, requiresAuth, refresh: fetchScore };
}
