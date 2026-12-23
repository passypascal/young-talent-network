import React from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Building, Inbox, Send } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import DataState from '@/components/DataState';
import JobsTab from '@/components/work/employer/JobsTab';
import TalentPool from '@/components/work/employer/TalentPool';
import ApplicationsTab from '@/components/work/employer/ApplicationsTab';
import WorkContacts from '@/components/work/WorkContacts';
import VerificationQueue from '@/components/work/VerificationQueue';
import { useAuthUserId } from '@/hooks/useTalentDashboard';
import { useCurrentUserType } from '@/hooks/useCurrentUserType';
import { useStaffPermissions } from '@/hooks/useStaffPermissions';
import { useIsVerifiedOrg, useWorkTracking } from '@/hooks/useWork';
import { useWorkT } from '@/i18n/work';

const TABS = ['jobs', 'talents', 'applications', 'contacts', 'verifications'];

const WorkEmployer: React.FC = () => {
  const { tw } = useWorkT();
  const { userId, ready } = useAuthUserId();
  const { userType, loading: typeLoading } = useCurrentUserType();
  const { isAdmin, loading: staffLoading } = useStaffPermissions();
  const [params, setParams] = useSearchParams();
  const queryClient = useQueryClient();
  const tab = TABS.includes(params.get('tab') || '') ? params.get('tab')! : 'jobs';
  const employer = userType === 'organization' || userType === 'agent' || isAdmin;
  const tracking = useWorkTracking(employer ? userId : null);
  const verifiedOrg = useIsVerifiedOrg(employer ? userId : null);
  const go = (changes: Record<string, string>) => setParams((prev) => { const next = new URLSearchParams(prev); Object.entries(changes).forEach(([k, v]) => { if (v) next.set(k, v); else next.delete(k); }); return next; }, { replace: true });
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['work-tracking', userId] });
  const loading = !ready || (!!userId && (typeLoading || staffLoading));
  const contacts = tracking.data?.contacts ?? [];

  return (
    <main className="mx-auto max-w-5xl space-y-5 p-4">
      <header className="space-y-2">
        <Button asChild variant="ghost" size="sm" className="-ml-2 gap-1"><Link to="/work"><ArrowLeft className="h-4 w-4" />YAT Work</Link></Button>
        <h1 className="flex items-center gap-2 text-2xl font-bold"><Building className="h-6 w-6 text-primary" aria-hidden="true" />{tw('emTitle')}</h1>
        <p className="text-sm text-muted-foreground">{tw('emSubtitle')}</p>
      </header>
      <DataState loading={loading}>
        {!userId ? <DataState empty emptyTitle={tw('signInTitle')} action={<Button asChild><Link to="/auth">{tw('signIn')}</Link></Button>} />
          : !employer ? <DataState empty emptyTitle={tw('emOnly')} emptyDescription={tw('emOnlyDesc')} action={<Button asChild variant="outline"><Link to="/work/cv">{tw('cvTitle')}</Link></Button>} />
          : (
            <Tabs value={tab} onValueChange={(value) => go({ tab: value })}>
              <TabsList className="h-auto flex-wrap justify-start">
                {TABS.map((key) => <TabsTrigger key={key} value={key}>{tw(`em.${key}`)}</TabsTrigger>)}
              </TabsList>
              <TabsContent value="jobs" className="mt-4"><JobsTab userId={userId} onSeeMatches={(jobId) => go({ tab: 'talents', job: jobId, page: '' })} /></TabsContent>
              <TabsContent value="talents" className="mt-4"><TalentPool userId={userId} /></TabsContent>
              <TabsContent value="applications" className="mt-4">
                <DataState loading={tracking.isLoading} error={tracking.isError ? 'error' : null} onRetry={() => void tracking.refetch()}>
                  <ApplicationsTab rows={tracking.data?.received ?? []} parties={tracking.data?.parties ?? {}} onChanged={refresh} />
                </DataState>
              </TabsContent>
              <TabsContent value="contacts" className="mt-4 space-y-4">
                <DataState loading={tracking.isLoading} error={tracking.isError ? 'error' : null} onRetry={() => void tracking.refetch()}>
                  <WorkContacts title={tw('contactsReceived')} icon={Inbox} userId={userId} parties={tracking.data?.parties ?? {}} onChanged={refresh}
                    rows={contacts.filter((c: any) => c.kind === 'spontaneous' && c.employer_id === userId)} empty={tw('contactsReceivedNone')} />
                  <WorkContacts title={tw('contactsSent')} icon={Send} userId={userId} parties={tracking.data?.parties ?? {}} onChanged={refresh}
                    rows={contacts.filter((c: any) => c.kind === 'invitation' && c.employer_id === userId)} empty={tw('contactsSentNone')} />
                </DataState>
              </TabsContent>
              <TabsContent value="verifications" className="mt-4 space-y-4">
                <p className="text-sm text-muted-foreground">{tw('vqDescOrg')}</p>
                {verifiedOrg.data === false && (
                  <Card className="border-dashed"><CardContent className="flex flex-wrap items-center justify-between gap-3 p-4 text-sm">
                    <p className="max-w-xl">{tw('vqNotVerified')}</p>
                    <Button asChild size="sm" variant="outline"><Link to="/verification">{tw('vqRequestBadge')}</Link></Button>
                  </CardContent></Card>
                )}
                <VerificationQueue scope="org" canDecide={verifiedOrg.data === true} />
              </TabsContent>
            </Tabs>
          )}
      </DataState>
    </main>
  );
};

export default WorkEmployer;
