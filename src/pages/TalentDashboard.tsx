import React from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import DataState from '@/components/DataState';
import AnalyticsDashboard from '@/components/talent-dashboard/AnalyticsDashboard';
import AvailabilityCard from '@/components/talent-dashboard/AvailabilityCard';
import WorkSection from '@/components/talent-dashboard/WorkSection';
import LearningsSection from '@/components/talent-dashboard/LearningsSection';
import LiveSection from '@/components/talent-dashboard/LiveSection';
import TVSection from '@/components/talent-dashboard/TVSection';
import EventsSection from '@/components/talent-dashboard/EventsSection';
import OrganizationsSection from '@/components/talent-dashboard/OrganizationsSection';
import OverviewSection from '@/components/talent-dashboard/OverviewSection';
import VerificationSection from '@/components/talent-dashboard/VerificationSection';
import SettingsSection from '@/components/talent-dashboard/SettingsSection';
import { useLanguage } from '@/i18n/LanguageContext';
import { useDashboardT } from '@/i18n/dashboard';
import { useAuthUserId, useTalentDashboard } from '@/hooks/useTalentDashboard';

const TABS = ['overview', 'work', 'learning', 'live', 'tv', 'events', 'organizations', 'verification', 'settings'];

const TalentDashboard: React.FC = () => {
  const { t } = useLanguage();
  const { td } = useDashboardT();
  const { userId, ready } = useAuthUserId();
  const q = useTalentDashboard(userId);
  const [params, setParams] = useSearchParams();
  const requested = params.get('tab') ?? '';
  const tab = TABS.includes(requested) ? requested : 'overview';
  const selectTab = (value: string) => setParams((prev) => { const next = new URLSearchParams(prev); next.set('tab', value); return next; }, { replace: true });

  return (
    <div className="min-h-screen bg-background px-4 pb-24 pt-4 md:p-6">
      <div className="mx-auto max-w-6xl space-y-6">
        <header>
          <h1 className="text-2xl font-bold text-foreground md:text-3xl">{t('talent.dashboard')}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{td('subtitle')}</p>
        </header>

        {ready && !userId ? (
          <DataState empty emptyTitle={td('signInTitle')} emptyDescription={td('signInDesc')} action={<Button asChild><Link to="/auth">{td('signIn')}</Link></Button>} />
        ) : (
          <DataState loading={!ready || q.isLoading} error={q.isError ? 'error' : null} onRetry={() => q.refetch()}>
            {q.data && userId && (
              <>
                <AvailabilityCard userId={userId} availability={q.data.profile?.availability ?? null} title={q.data.profile?.professional_title} />
                <AnalyticsDashboard data={q.data} />
                <Tabs value={tab} onValueChange={selectTab} className="space-y-4">
                  <TabsList className="flex h-auto w-full justify-start overflow-x-auto">
                    {TABS.map((key) => <TabsTrigger key={key} value={key} className="shrink-0">{td(key)}</TabsTrigger>)}
                  </TabsList>
                  <TabsContent value="overview"><OverviewSection /></TabsContent>
                  <TabsContent value="work"><WorkSection data={q.data} /></TabsContent>
                  <TabsContent value="learning"><LearningsSection data={q.data} /></TabsContent>
                  <TabsContent value="live"><LiveSection data={q.data} /></TabsContent>
                  <TabsContent value="tv"><TVSection data={q.data} /></TabsContent>
                  <TabsContent value="events"><EventsSection data={q.data} /></TabsContent>
                  <TabsContent value="organizations"><OrganizationsSection data={q.data} /></TabsContent>
                  <TabsContent value="verification"><VerificationSection userId={userId} /></TabsContent>
                  <TabsContent value="settings">
                    {q.data.profile && <SettingsSection profile={q.data.profile} />}
                  </TabsContent>
                </Tabs>
              </>
            )}
          </DataState>
        )}
      </div>
    </div>
  );
};

export default TalentDashboard;
