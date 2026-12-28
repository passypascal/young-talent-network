import CvMediaSelection from '@/components/media/CvMediaSelection';
import React from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, FileText } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import DataState from '@/components/DataState';
import CvItems from '@/components/work/cv/CvItems';
import CvPreferences from '@/components/work/cv/CvPreferences';
import CvSkills from '@/components/work/cv/CvSkills';
import CvSuggestions from '@/components/work/cv/CvSuggestions';
import WorkTracking from '@/components/work/cv/WorkTracking';
import { useAuthUserId } from '@/hooks/useTalentDashboard';
import { useMyCv } from '@/hooks/useWork';
import { useWorkT } from '@/i18n/work';
import { cvSuggestions } from '@/lib/workMatching';

const TABS = ['cv', 'preferences', 'tracking'];

const WorkCv: React.FC = () => {
  const { tw } = useWorkT();
  const { userId, ready } = useAuthUserId();
  const [params, setParams] = useSearchParams();
  const tab = TABS.includes(params.get('tab') || '') ? params.get('tab')! : 'cv';
  const cv = useMyCv(userId);
  const data = cv.data;

  return (
    <main className="mx-auto max-w-5xl space-y-5 p-4">
      <header className="space-y-2">
        <Button asChild variant="ghost" size="sm" className="-ml-2 gap-1"><Link to="/work"><ArrowLeft className="h-4 w-4" />YAT Work</Link></Button>
        <h1 className="flex items-center gap-2 text-2xl font-bold"><FileText className="h-6 w-6 text-primary" aria-hidden="true" />{tw('cvTitle')}</h1>
        <p className="text-sm text-muted-foreground">{tw('cvSubtitle')}</p>
      </header>
      {ready && !userId ? (
        <DataState empty emptyTitle={tw('signInTitle')} action={<Button asChild><Link to="/auth">{tw('signIn')}</Link></Button>} />
      ) : (
        <Tabs value={tab} onValueChange={(value) => setParams((prev) => { const next = new URLSearchParams(prev); next.set('tab', value); return next; }, { replace: true })}>
          <TabsList className="h-auto flex-wrap justify-start">
            <TabsTrigger value="cv">{tw('tabCv')}</TabsTrigger>
            <TabsTrigger value="preferences">{tw('tabPrefs')}</TabsTrigger>
            <TabsTrigger value="tracking">{tw('tabTracking')}</TabsTrigger>
          </TabsList>
          <TabsContent value="cv" className="mt-4">
            <DataState loading={!ready || cv.isLoading} error={cv.isError ? 'error' : null} onRetry={() => void cv.refetch()}>
              {data && userId && (
                <div className="space-y-4">
                  <CvSuggestions userId={userId} suggestions={cvSuggestions(data.activity, data)} />
                  <CvItems type="experience" userId={userId} rows={data.experiences} verifications={data.verifications} />
                  <CvItems type="education" userId={userId} rows={data.education} verifications={data.verifications} />
                  <CvItems type="achievement" userId={userId} rows={data.achievements} verifications={data.verifications} />
                  <CvMediaSelection userId={userId}/>
                  <CvSkills userId={userId} skills={data.skills} catalog={data.catalog} languages={data.profile?.languages ?? []} mediaCount={data.mediaCount} />
                </div>
              )}
            </DataState>
          </TabsContent>
          <TabsContent value="preferences" className="mt-4">
            <DataState loading={!ready || cv.isLoading} error={cv.isError ? 'error' : null} onRetry={() => void cv.refetch()}>
              {data && userId && <CvPreferences userId={userId} prefs={data.prefs} availability={data.profile?.availability ?? null} />}
            </DataState>
          </TabsContent>
          <TabsContent value="tracking" className="mt-4">{userId && <WorkTracking userId={userId} />}</TabsContent>
        </Tabs>
      )}
    </main>
  );
};

export default WorkCv;
