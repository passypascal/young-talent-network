import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Briefcase, FileText, Building, MapPin, Clock, Calendar, Loader2 } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import DataState from '@/components/DataState';
import { supabase } from '@/integrations/supabase/client';
import { useLanguage } from '@/i18n/LanguageContext';
import { useToast } from '@/hooks/use-toast';
import { useWorkT } from '@/i18n/work';
import { CONTRACT_TYPES } from '@/lib/workMatching';

interface TalentViewProps {
  selectedTab: string;
  onTabChange: (value: string) => void;
  handleApplyClick: (event: React.MouseEvent) => void;
  handleCardClick: (id: number) => void;
}
interface Job { id: string; title: string; description: string | null; location: string | null; job_type: string | null; requirements: string[] | null; created_at: string; required_skills?: string[] | null; work_mode?: string | null; salary_range?: string | null; start_availability?: string | null; min_experience_years?: number | null }

const TalentView: React.FC<TalentViewProps> = ({ selectedTab, onTabChange }) => {
  const { t, language } = useLanguage();
  const { toast } = useToast();
  const { tw } = useWorkT();
  const report = async (job: Job) => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { navigate('/auth'); return; }
    if (!window.confirm(tw('reportConfirm'))) return;
    const { error: reportError } = await supabase.from('moderation_reports').insert({ content_type: 'job', content_id: job.id, content_excerpt: job.title.slice(0, 200), reason: 'user_report', source: 'user', reporter_user_id: user.id });
    toast(reportError ? { title: tw('saveError'), description: reportError.message, variant: 'destructive' } : { title: tw('reported') });
  };
  const navigate = useNavigate();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [revision, setRevision] = useState(0);
  const [actingId, setActingId] = useState<string | null>(null);
  const [appliedIds, setAppliedIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const { data, error: jobsError } = await supabase.from('job_postings').select('id,title,description,location,job_type,requirements,created_at,required_skills,work_mode,salary_range,start_availability,min_experience_years').eq('status', 'open').order('created_at', { ascending: false }).limit(50);
        if (jobsError) throw jobsError;
        if (active) setJobs((data ?? []) as Job[]);
      } catch (loadError) {
        if (!active) return;
        setJobs([]);
        setError(loadError instanceof Error ? loadError.message : 'Unable to load jobs');
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => { active = false; };
  }, [revision]);

  const apply = async (jobId: string) => {
    setActingId(jobId);
    try {
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError) throw authError;
      if (!user) { navigate('/auth'); return; }
      if (!window.confirm(t('work.confirmApplication'))) return;
      const { error: insertError } = await supabase.from('job_applications').insert({ job_id: jobId, applicant_id: user.id, cover_letter: t('work.applicationCoverLetter') });
      if (insertError) {
        if (insertError.code === '23505') {
          setAppliedIds((current) => new Set(current).add(jobId));
          toast({ title: t('work.alreadyApplied') });
          return;
        }
        throw insertError;
      }
      setAppliedIds((current) => new Set(current).add(jobId));
      toast({ title: t('work.applicationSent') });
    } catch (applyError) {
      toast({ title: t('work.applicationFailed'), description: applyError instanceof Error ? applyError.message : undefined, variant: 'destructive' });
    } finally {
      setActingId(null);
    }
  };

  const emptyOpportunityAction = <Button asChild variant="outline"><Link to="/talent-marketplace">{t('work.exploreTalentMarketplace')}</Link></Button>;

  return (
    <Tabs value={selectedTab} onValueChange={onTabChange}>
      <TabsList className="mb-6 h-auto flex-wrap">
        <TabsTrigger value="opportunities" className="flex items-center gap-2"><Briefcase className="h-4 w-4" />{t('work.jobsAndGigs')}</TabsTrigger>
        <TabsTrigger value="scholarships" className="flex items-center gap-2"><FileText className="h-4 w-4" />{t('work.scholarships')}</TabsTrigger>
        <TabsTrigger value="mentorships" className="flex items-center gap-2"><Building className="h-4 w-4" />{t('work.mentorships')}</TabsTrigger>
      </TabsList>

      <TabsContent value="opportunities">
        <DataState loading={loading} error={error} onRetry={() => setRevision((value) => value + 1)} empty={!loading && !error && jobs.length === 0} emptyTitle={t('work.noOpportunities')} emptyDescription={t('work.noOpportunitiesTalent')} action={emptyOpportunityAction}>
          {!loading && !error && jobs.length > 0 && <div className="space-y-4">{jobs.map((job) => (
            <Card key={job.id} className="p-4">
              <div className="flex items-start justify-between gap-3"><div><h3 className="text-lg font-bold">{job.title}</h3>{job.location && <p className="mt-1 flex items-center gap-1 text-sm text-muted-foreground"><MapPin className="h-4 w-4" />{job.location}</p>}</div><Badge variant="secondary">{job.job_type ? ((CONTRACT_TYPES as readonly string[]).includes(job.job_type) ? tw(`ct.${job.job_type}`) : job.job_type) : t('work.jobOpenings')}</Badge></div>
              {job.description && <p className="mt-3 whitespace-pre-line text-sm text-muted-foreground">{job.description}</p>}
              {(job.work_mode || job.salary_range || job.start_availability || job.min_experience_years) && <p className="mt-2 text-xs text-muted-foreground">{[job.work_mode ? tw(`wm.${job.work_mode}`) : '', job.min_experience_years ? `${tw('jMinYears')} : ${job.min_experience_years}` : '', job.start_availability ? `${tw('jAvailability')} : ${job.start_availability}` : '', job.salary_range].filter(Boolean).join(' · ')}</p>}
              {(job.required_skills?.length ?? 0) > 0 && <div className="mt-3 flex flex-wrap gap-2">{job.required_skills!.map((skill) => <Badge key={skill} variant="outline">{skill}</Badge>)}</div>}
              {(job.requirements?.length ?? 0) > 0 && <div className="mt-3 flex flex-wrap gap-2">{job.requirements!.slice(0, 6).map((requirement) => <Badge key={requirement} variant="outline">{requirement}</Badge>)}</div>}
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <span className="flex items-center gap-1 text-xs text-muted-foreground"><Calendar className="h-4 w-4" />{new Date(job.created_at).toLocaleDateString(language)}</span>
                <Button variant="ghost" size="sm" onClick={() => void report(job)}>{tw('report')}</Button>
                <Button onClick={() => void apply(job.id)} disabled={actingId === job.id || appliedIds.has(job.id)} className="gap-2">
                  {actingId === job.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Clock className="h-4 w-4" />}{appliedIds.has(job.id) ? t('work.alreadyApplied') : t('work.apply')}
                </Button>
              </div>
            </Card>
          ))}</div>}
        </DataState>
      </TabsContent>
      <TabsContent value="scholarships"><DataState empty emptyTitle={t('work.noScholarships')} emptyDescription={t('work.noSpecializedOpportunities')} action={emptyOpportunityAction} /></TabsContent>
      <TabsContent value="mentorships"><DataState empty emptyTitle={t('work.noMentorships')} emptyDescription={t('work.noSpecializedOpportunities')} action={emptyOpportunityAction} /></TabsContent>
    </Tabs>
  );
};

export default TalentView;
