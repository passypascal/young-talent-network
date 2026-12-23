import React, { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Link2, Plus } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useWorkT } from '@/i18n/work';
import type { Suggestion } from '@/lib/workMatching';

const db = supabase as any;
const KIND: Record<string, string> = { yat_learning: 'sugCourse', yat_work: 'sugJob', yat_events: 'sugEvent' };
const SOURCE: Record<string, string> = { yat_learning: 'srcLearning', yat_work: 'srcWork', yat_events: 'srcEvents' };

/** Real YAT activity the member can add to the CV. Nothing is added without a click. */
const CvSuggestions: React.FC<{ userId: string; suggestions: Suggestion[] }> = ({ userId, suggestions }) => {
  const { tw, formatDate } = useWorkT();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [adding, setAdding] = useState<string | null>(null);

  const add = async (s: Suggestion) => {
    setAdding(s.source_ref);
    const base = { user_id: userId, source: s.source, source_ref: s.source_ref };
    const day = s.date ? s.date.slice(0, 10) : null;
    const result = s.target === 'experience'
      ? await db.from('talent_experiences').insert({ ...base, title: s.title, organization: s.organization, start_date: day })
      : s.target === 'education'
        ? await db.from('talent_education').insert({ ...base, institution: 'YAT Learning', degree: s.title, education_type: 'training', end_year: day ? Number(day.slice(0, 4)) : null })
        : await db.from('talent_achievements').insert({ ...base, title: s.title, date: day, achievement_type: 'performance' });
    setAdding(null);
    if (result.error && result.error.code !== '23505') return toast({ title: tw('saveError'), description: result.error.message, variant: 'destructive' });
    toast({ title: tw('sugAdded') });
    await queryClient.invalidateQueries({ queryKey: ['work-cv', userId] });
  };

  return (
    <Card>
      <CardHeader className="pb-3"><CardTitle className="flex items-center gap-2 text-base"><Link2 className="h-4 w-4 text-primary" />{tw('sugTitle')}</CardTitle><CardDescription>{tw('sugDesc')}</CardDescription></CardHeader>
      <CardContent>
        {suggestions.length === 0 ? <p className="text-sm text-muted-foreground">{tw('sugNone')}</p> : (
          <ul className="divide-y divide-border">{suggestions.map((s) => (
            <li key={`${s.source}-${s.source_ref}`} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div className="min-w-0">
                <p className="font-medium">{s.title}</p>
                <p className="text-xs text-muted-foreground">{[tw(KIND[s.source]), s.organization, formatDate(s.date)].filter(Boolean).join(' · ')}</p>
                <div className="mt-1 flex flex-wrap gap-2"><Badge variant="secondary" className="font-normal">{tw('source')} : {tw(SOURCE[s.source])}</Badge>{s.possibleDuplicate && <Badge variant="outline">{tw('sugPossibleDup')}</Badge>}</div>
              </div>
              <Button size="sm" variant="outline" disabled={adding === s.source_ref} onClick={() => void add(s)} className="gap-1"><Plus className="h-4 w-4" />{tw('sugAdd')}</Button>
            </li>
          ))}</ul>
        )}
      </CardContent>
    </Card>
  );
};

export default CvSuggestions;
