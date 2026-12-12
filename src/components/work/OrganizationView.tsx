import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Briefcase, Building, Heart, MapPin, Plus } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import DataState from '@/components/DataState';
import { QuickCreateDialog } from '@/components/create/QuickCreateDialog';
import { supabase } from '@/integrations/supabase/client';
import { useLanguage } from '@/i18n/LanguageContext';

interface OrganizationViewProps {
  selectedTab: string;
  onTabChange: (value: string) => void;
  handleApplyClick: (event: React.MouseEvent) => void;
  handleCardClick: (id: number) => void;
}
interface Talent { id: string; name: string; avatar_url: string | null; city: string | null; country: string | null; sport_type: string | null }
interface Job { id: string; title: string; location: string | null; status: string | null; created_at: string }

const OrganizationView: React.FC<OrganizationViewProps> = ({ selectedTab, onTabChange }) => {
  const { t } = useLanguage();
  const [talents, setTalents] = useState<Talent[]>([]);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [userId, setUserId] = useState<string | null>(null);
  const [loadingTalents, setLoadingTalents] = useState(true);
  const [loadingJobs, setLoadingJobs] = useState(true);
  const [talentError, setTalentError] = useState<string | null>(null);
  const [jobError, setJobError] = useState<string | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);

  const loadTalents = useCallback(async () => {
    setLoadingTalents(true);
    setTalentError(null);
    try {
      const { data, error } = await supabase.from('profiles').select('id,name,avatar_url,city,country,sport_type').eq('user_type', 'talent').order('created_at', { ascending: false }).limit(24);
      if (error) throw error;
      setTalents((data ?? []) as Talent[]);
    } catch (error) {
      setTalents([]);
      setTalentError(error instanceof Error ? error.message : 'Unable to load talents');
    } finally { setLoadingTalents(false); }
  }, []);

  const loadJobs = useCallback(async () => {
    setLoadingJobs(true);
    setJobError(null);
    try {
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError) throw authError;
      setUserId(user?.id ?? null);
      if (!user) { setJobs([]); return; }
      const { data, error } = await supabase.from('job_postings').select('id,title,location,status,created_at').eq('organization_id', user.id).order('created_at', { ascending: false });
      if (error) throw error;
      setJobs((data ?? []) as Job[]);
    } catch (error) {
      setJobs([]);
      setJobError(error instanceof Error ? error.message : 'Unable to load job postings');
    } finally { setLoadingJobs(false); }
  }, []);

  useEffect(() => { void loadTalents(); void loadJobs(); }, [loadJobs, loadTalents]);

  return (
    <Tabs value={selectedTab} onValueChange={onTabChange}>
      <TabsList className="mb-6">
        <TabsTrigger value="talents" className="flex items-center gap-2"><Heart className="h-4 w-4" />{t('work.findTalents')}</TabsTrigger>
        <TabsTrigger value="posted" className="flex items-center gap-2"><Briefcase className="h-4 w-4" />{t('work.myPostings')}</TabsTrigger>
      </TabsList>

      <TabsContent value="talents">
        <DataState loading={loadingTalents} error={talentError} onRetry={() => void loadTalents()} empty={!loadingTalents && !talentError && talents.length === 0} emptyTitle={t('work.noTalents')} emptyDescription={t('work.noTalentsDescription')} action={<Button asChild variant="outline"><Link to="/advanced-search">{t('sidebar.advancedSearch')}</Link></Button>}>
          {!loadingTalents && !talentError && talents.length > 0 && <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{talents.map((talent) => (
            <Card key={talent.id} className="p-4 text-center">
              <Avatar className="mx-auto h-16 w-16"><AvatarImage src={talent.avatar_url || ''} /><AvatarFallback>{talent.name.slice(0, 2)}</AvatarFallback></Avatar>
              <h3 className="mt-3 font-semibold">{talent.name}</h3>
              {talent.sport_type && <p className="text-sm text-muted-foreground">{talent.sport_type}</p>}
              {(talent.city || talent.country) && <p className="mt-1 flex items-center justify-center gap-1 text-xs text-muted-foreground"><MapPin className="h-3 w-3" />{[talent.city, talent.country].filter(Boolean).join(', ')}</p>}
              <Button asChild size="sm" variant="outline" className="mt-3 w-full"><Link to={`/talent/${talent.id}`}>{t('common.viewFullProfile')}</Link></Button>
            </Card>
          ))}</div>}
        </DataState>
      </TabsContent>

      <TabsContent value="posted">
        <DataState loading={loadingJobs} error={jobError} onRetry={() => void loadJobs()} empty={!loadingJobs && !jobError && jobs.length === 0} emptyTitle={userId ? t('work.noPostings') : t('activity.signInTitle')} emptyDescription={userId ? t('work.noPostingsDescription') : t('activity.signInDescription')} action={userId ? <Button onClick={() => setDialogOpen(true)}><Plus className="mr-1 h-4 w-4" />{t('work.postOpportunity')}</Button> : <Button asChild><Link to="/auth">{t('activity.signIn')}</Link></Button>}>
          {!loadingJobs && !jobError && jobs.length > 0 && <div className="space-y-3">{jobs.map((job) => <Card key={job.id} className="flex items-center gap-3 p-4"><Building className="h-5 w-5 text-primary" /><div className="min-w-0 flex-1"><h3 className="font-semibold">{job.title}</h3><p className="text-sm text-muted-foreground">{job.location || job.status}</p></div></Card>)}</div>}
        </DataState>
      </TabsContent>
      <QuickCreateDialog open={dialogOpen} onOpenChange={setDialogOpen} type="job" onCreated={() => void loadJobs()} />
    </Tabs>
  );
};

export default OrganizationView;
