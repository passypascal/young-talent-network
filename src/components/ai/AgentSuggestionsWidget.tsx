import { useCallback, useEffect, useState } from 'react';
import { Sparkles, ArrowRight, X, RefreshCw, TrendingUp, Lightbulb, Loader2, Trophy, Target } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import DataState from '@/components/DataState';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '@/i18n/LanguageContext';

interface Suggestion {
  id: string;
  suggestion_type: string;
  title: string;
  description: string;
  action_link?: string;
  action_data?: { priority?: string; match_score?: number };
  dismissed?: boolean;
}
interface PlatformInsights { trending: string; growth: string; tip: string }
interface ScoreBreakdown { strengths: string[]; improvements: string[] }

export const AgentSuggestionsWidget = () => {
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [insights, setInsights] = useState<PlatformInsights | null>(null);
  const [yatScore, setYatScore] = useState<number | null>(null);
  const [completion, setCompletion] = useState<number | null>(null);
  const [breakdown, setBreakdown] = useState<ScoreBreakdown | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [generationError, setGenerationError] = useState<string | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const { toast } = useToast();
  const { t } = useLanguage();
  const navigate = useNavigate();

  const loadSuggestions = useCallback(async (uid: string) => {
    setLoadingSuggestions(true);
    setLoadError(null);
    try {
      const { data, error } = await supabase
        .from('agent_suggestions')
        .select('*')
        .eq('user_id', uid)
        .eq('dismissed', false)
        .order('created_at', { ascending: false })
        .limit(8);
      if (error) throw error;
      setSuggestions((data ?? []) as Suggestion[]);
    } catch (error) {
      setSuggestions([]);
      setLoadError(error instanceof Error ? error.message : 'Unable to load suggestions');
    } finally {
      setLoadingSuggestions(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const initialize = async () => {
      setAuthLoading(true);
      const { data: { user }, error } = await supabase.auth.getUser();
      if (!active) return;
      if (error) {
        setLoadError(error.message);
        setUserId(null);
        setAuthLoading(false);
        return;
      }
      setUserId(user?.id ?? null);
      setAuthLoading(false);
      if (user) await loadSuggestions(user.id);
    };
    void initialize();
    const { data: { subscription } } = supabase.auth.onAuthStateChange(() => void initialize());
    return () => { active = false; subscription.unsubscribe(); };
  }, [loadSuggestions]);

  const refreshSuggestions = async () => {
    if (!userId) return;
    setGenerating(true);
    setGenerationError(null);
    try {
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();
      if (sessionError) throw sessionError;
      if (!session) throw new Error(t('assistant.signInRequired'));
      const { data, error } = await supabase.functions.invoke('ai-agent', {});
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      if (data?.platform_insights) setInsights(data.platform_insights);
      if (typeof data?.yat_score === 'number') setYatScore(data.yat_score);
      if (typeof data?.profile_completion === 'number') setCompletion(data.profile_completion);
      if (data?.score_breakdown) setBreakdown(data.score_breakdown);
      await loadSuggestions(userId);
    } catch (error) {
      const message = error instanceof Error ? error.message : t('assistant.generationFailed');
      setGenerationError(message);
      toast({ title: t('assistant.generationFailed'), description: message, variant: 'destructive' });
    } finally {
      setGenerating(false);
    }
  };

  const dismissSuggestion = async (suggestion: Suggestion) => {
    const { error } = await supabase.from('agent_suggestions').update({ dismissed: true }).eq('id', suggestion.id);
    if (error) {
      toast({ title: t('common.loadError'), description: error.message, variant: 'destructive' });
      return;
    }
    setSuggestions((current) => current.filter((item) => item.id !== suggestion.id));
  };

  const typeColors: Record<string, string> = {
    event: 'bg-primary/10 text-primary', job: 'bg-emerald-500/10 text-emerald-500', opportunity: 'bg-emerald-500/10 text-emerald-500',
    connection: 'bg-violet-500/10 text-violet-500', organization: 'bg-cyan-500/10 text-cyan-500', agent: 'bg-fuchsia-500/10 text-fuchsia-500',
    mentor: 'bg-amber-500/10 text-amber-500', sponsor: 'bg-rose-500/10 text-rose-500', recruiter: 'bg-teal-500/10 text-teal-500',
    learning: 'bg-orange-500/10 text-orange-500', profile: 'bg-amber-500/10 text-amber-500', community: 'bg-pink-500/10 text-pink-500', general: 'bg-muted text-muted-foreground',
  };

  return (
    <Card className="space-y-4 p-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2"><Sparkles className="h-5 w-5 text-primary" /><h3 className="text-sm font-semibold">{t('assistant.agentTitle')}</h3></div>
        {userId && (
          <Button variant="ghost" size="sm" onClick={() => void refreshSuggestions()} disabled={generating || loadingSuggestions} aria-label={t('assistant.generate')}>
            {generating ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
          </Button>
        )}
      </div>

      {(yatScore !== null || completion !== null) && (
        <div className="space-y-2 rounded-lg bg-gradient-to-br from-primary/10 to-accent/5 p-3">
          {yatScore !== null && <div><div className="mb-1 flex items-center justify-between text-xs font-medium"><span className="flex items-center gap-1"><Trophy className="h-3.5 w-3.5 text-amber-500" />YAT Score</span><span className="font-bold text-primary">{yatScore}/100</span></div><Progress value={yatScore} className="h-1.5" /></div>}
          {completion !== null && <div><div className="mb-1 flex items-center justify-between text-xs font-medium"><span className="flex items-center gap-1"><Target className="h-3.5 w-3.5 text-primary" />{t('assistant.profileCompletion')}</span><span>{completion}%</span></div><Progress value={completion} className="h-1.5" /></div>}
          {breakdown && <div className="space-y-1 pt-1 text-[11px]">{breakdown.strengths?.slice(0, 2).map((item, index) => <div key={`s${index}`} className="text-emerald-600 dark:text-emerald-400">✓ {item}</div>)}{breakdown.improvements?.slice(0, 2).map((item, index) => <div key={`i${index}`} className="text-amber-600 dark:text-amber-400">→ {item}</div>)}</div>}
        </div>
      )}

      {insights && <div className="space-y-2 rounded-lg bg-gradient-to-r from-primary/5 to-accent/5 p-3">{insights.trending && <div className="flex items-start gap-2 text-xs"><TrendingUp className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" /><span>{insights.trending}</span></div>}{insights.tip && <div className="flex items-start gap-2 text-xs"><Lightbulb className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500" /><span>{insights.tip}</span></div>}</div>}
      {generationError && <DataState error={generationError} onRetry={() => void refreshSuggestions()} className="py-4" />}

      <DataState
        loading={authLoading || loadingSuggestions}
        error={loadError}
        onRetry={() => userId ? void loadSuggestions(userId) : window.location.reload()}
        empty={!authLoading && !loadingSuggestions && !loadError && suggestions.length === 0}
        emptyTitle={userId ? t('assistant.noSuggestions') : t('assistant.signInTitle')}
        emptyDescription={userId ? t('assistant.noSuggestionsDescription') : t('assistant.signInDescription')}
        action={userId
          ? <Button size="sm" variant="outline" onClick={() => void refreshSuggestions()} disabled={generating}>{t('assistant.generate')}</Button>
          : <Button size="sm" onClick={() => navigate('/auth')}>{t('activity.signIn')}</Button>}
        className="py-4"
      >
        {!loadingSuggestions && !loadError && suggestions.length > 0 && <div className="space-y-2">{suggestions.map((suggestion) => {
          const matchScore = suggestion.action_data?.match_score;
          const priority = suggestion.action_data?.priority;
          return (
            <div key={suggestion.id} className="group flex items-start gap-2 rounded-lg p-2 transition-colors hover:bg-muted/50">
              <Badge variant="outline" className={`shrink-0 text-[10px] ${typeColors[suggestion.suggestion_type] || typeColors.general}`}>{suggestion.suggestion_type}</Badge>
              <div className="min-w-0 flex-1"><div className="flex items-center gap-1.5"><p className="flex-1 truncate text-xs font-medium">{suggestion.title}</p>{typeof matchScore === 'number' && <span className="shrink-0 text-[10px] font-bold text-muted-foreground">{matchScore}%</span>}{priority === 'high' && <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-destructive" />}</div><p className="line-clamp-2 text-[11px] text-muted-foreground">{suggestion.description}</p></div>
              <div className="flex shrink-0 gap-1 opacity-100 transition-opacity md:opacity-0 md:group-hover:opacity-100">{suggestion.action_link && <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => navigate(suggestion.action_link!)} aria-label={t('common.view')}><ArrowRight className="h-3 w-3" /></Button>}<Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => void dismissSuggestion(suggestion)} aria-label={t('assistant.dismiss')}><X className="h-3 w-3" /></Button></div>
            </div>
          );
        })}</div>}
      </DataState>
    </Card>
  );
};
