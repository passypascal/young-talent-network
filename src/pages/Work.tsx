import AdBanner from '@/components/AdBanner';
import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Briefcase, Users, Building, TrendingUp, FileText, Sparkles, Target, Loader2, RefreshCw } from 'lucide-react';
import GlassMorphism from '@/components/GlassMorphism';
import WorkHubEntry from '@/components/work/WorkHubEntry';
import TalentView from '@/components/work/TalentView';
import OrganizationView from '@/components/work/OrganizationView';
import SearchHeader from '@/components/work/SearchHeader';
import TalentSearchCards from '@/components/TalentSearchCards';
import SuccessStories from '@/components/work/SuccessStories';
import WorkAIPanel from '@/components/work/WorkAIPanel';
import { useLanguage } from '@/i18n/LanguageContext';
import { useServiceStats } from '@/hooks/useServiceStats';
import { useCurrentUserType } from '@/hooks/useCurrentUserType';
import { QuickCreateDialog } from '@/components/create/QuickCreateDialog';

const Work: React.FC = () => {
  const { t, language } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();
  const path = searchParams.get('path') || '';
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedTab, setSelectedTab] = useState('opportunities');
  const [viewMode, setViewMode] = useState<'resumes' | 'jobs'>('jobs');
  const [activeTab, setActiveTab] = useState('overview');
  const [jobDialogOpen, setJobDialogOpen] = useState(false);
  const { metrics, retry, hasErrors } = useServiceStats('work');
  const { userType } = useCurrentUserType();

  useEffect(() => {
    if (path === 'talent') {
      setSelectedTab('opportunities');
      setViewMode('jobs');
    } else if (path === 'organization') {
      setSelectedTab('talents');
      setViewMode('resumes');
    }
  }, [path]);

  const handleBack = () => setSearchParams({});
  const handleApplyClick = (e: React.MouseEvent) => { e.stopPropagation(); };
  const handleCardClick = (id: number) => { console.log('Card clicked:', id); };

  const stats = [
    { key: 'openOpportunities', label: t('work.openOpportunities'), icon: Briefcase },
    { key: 'activeTalents', label: t('work.activeTalents'), icon: Users },
    { key: 'organizations', label: t('work.organizations'), icon: Building },
    { key: 'successRate', label: t('work.successRate'), icon: TrendingUp },
  ];

  const metricValue = (key: string) => {
    const metric = metrics[key];
    if (!metric || metric.status === 'loading') return <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" aria-label={t('common.loading')} />;
    if (metric.status === 'unavailable') return <span className="text-sm font-medium text-muted-foreground">{t('common.unavailable')}</span>;
    return <>{new Intl.NumberFormat(language).format(metric.value)}{metric.suffix || ''}</>;
  };

  // Detail views
  if (path === 'talent' || path === 'organization') {
    return (
      <div className="min-h-screen bg-gradient-to-b from-blue-50 via-purple-50 to-pink-50">
        <main className="container mx-auto px-4 py-12">
        <AdBanner placement="banner" className="mb-4" />
          <GlassMorphism className="p-6 mb-6">
            <SearchHeader
              path={path}
              searchTerm={searchTerm}
              onSearchChange={setSearchTerm}
              onBack={handleBack}
            />

            <Tabs value={viewMode} onValueChange={(v) => setViewMode(v as 'jobs' | 'resumes')}>
              <TabsList className="mb-6 w-full md:w-auto">
                <TabsTrigger value="jobs" className="flex items-center gap-2">
                  <Briefcase className="h-4 w-4" />
                  <span>{t('work.jobOpenings')}</span>
                </TabsTrigger>
                <TabsTrigger value="resumes" className="flex items-center gap-2">
                  <FileText className="h-4 w-4" />
                  <span>{t('work.resumes')}</span>
                </TabsTrigger>
              </TabsList>

              <TabsContent value="jobs">
                {path === 'talent' ? (
                  <TalentView
                    selectedTab={selectedTab}
                    onTabChange={setSelectedTab}
                    handleApplyClick={handleApplyClick}
                    handleCardClick={handleCardClick}
                  />
                ) : (
                  <OrganizationView
                    selectedTab={selectedTab}
                    onTabChange={setSelectedTab}
                    handleApplyClick={handleApplyClick}
                    handleCardClick={handleCardClick}
                  />
                )}
              </TabsContent>

              <TabsContent value="resumes">
                <TalentSearchCards />
              </TabsContent>
            </Tabs>
          </GlassMorphism>

          <GlassMorphism className="p-6">
            <h2 className="text-xl font-bold mb-4">{t('work.successStories')}</h2>
            <SuccessStories />
          </GlassMorphism>
        </main>
      </div>
    );
  }

  // Hub overview
  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50 via-purple-50 to-pink-50">
      <main className="container mx-auto px-4 py-12">
        <GlassMorphism className="p-6">
          <div className="flex items-center justify-between mb-8 flex-wrap gap-4">
            <div className="flex items-center gap-3">
              <Briefcase className="h-8 w-8 text-blue-600" />
              <div>
                <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-pink-600 bg-clip-text text-transparent">
                  {t('work.title') || 'YAT Work'}
                </h1>
                <p className="text-muted-foreground">{t('work.subtitle')}</p>
              </div>
            </div>
            <div className="flex gap-2">
              <Button onClick={() => setSearchParams({ path: 'talent' })}>
                {t('work.findOpportunities')}
              </Button>
              <Button variant="outline" onClick={() => setSearchParams({ path: 'organization' })}>
                {t('work.findTalents')}
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
            {stats.map((s) => (
              <Card key={s.key} className="p-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm text-muted-foreground">{s.label}</p>
                    <div className="mt-1 min-h-8 text-2xl font-bold">{metricValue(s.key)}</div>
                  </div>
                  <s.icon className="h-8 w-8 text-primary" />
                </div>
              </Card>
            ))}
          </div>

          {hasErrors && (
            <Button type="button" variant="outline" size="sm" onClick={retry} className="mb-6 gap-2">
              <RefreshCw className="h-4 w-4" />{t('common.retry')}
            </Button>
          )}

          {metrics.openOpportunities?.status === 'value' && metrics.openOpportunities.value === 0 && (
            <Card className="mb-8 p-6 text-center">
              <Briefcase className="mx-auto mb-3 h-8 w-8 text-muted-foreground" />
              <h2 className="text-lg font-semibold">{t('work.noOpportunities')}</h2>
              <p className="mx-auto mt-1 max-w-xl text-sm text-muted-foreground">
                {userType === 'organization' || userType === 'org' ? t('work.noOpportunitiesOrganization') : t('work.noOpportunitiesTalent')}
              </p>
              <Button
                className="mt-4"
                onClick={() => userType === 'organization' || userType === 'org' ? setJobDialogOpen(true) : setSearchParams({ path: 'talent' })}
              >
                {userType === 'organization' || userType === 'org' ? t('work.postOpportunity') : t('work.findOpportunities')}
              </Button>
            </Card>
          )}

          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="overview">{t('work.overview')}</TabsTrigger>
              <TabsTrigger value="opportunities">{t('work.opportunitiesTab')}</TabsTrigger>
              <TabsTrigger value="stories">{t('work.storiesTab')}</TabsTrigger>
            </TabsList>

            <TabsContent value="overview" className="space-y-6 mt-6">
              <WorkAIPanel />
              <WorkHubEntry />
            </TabsContent>

            <TabsContent value="opportunities" className="mt-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Card
                  className="p-6 hover:shadow-lg transition-shadow cursor-pointer"
                  onClick={() => setSearchParams({ path: 'talent' })}
                >
                  <div className="text-center">
                    <div className="inline-block p-4 bg-blue-100 rounded-full mb-4">
                      <Target className="h-12 w-12 text-blue-600" />
                    </div>
                    <h3 className="text-xl font-bold mb-2">{t('work.dreamStage')}</h3>
                    <p className="text-muted-foreground mb-4">{t('work.dreamStageDesc')}</p>
                    <Button className="w-full">{t('work.forTalents')}</Button>
                  </div>
                </Card>
                <Card
                  className="p-6 hover:shadow-lg transition-shadow cursor-pointer"
                  onClick={() => setSearchParams({ path: 'organization' })}
                >
                  <div className="text-center">
                    <div className="inline-block p-4 bg-pink-100 rounded-full mb-4">
                      <Sparkles className="h-12 w-12 text-pink-600" />
                    </div>
                    <h3 className="text-xl font-bold mb-2">{t('work.dreamTeam')}</h3>
                    <p className="text-muted-foreground mb-4">{t('work.dreamTeamDesc')}</p>
                    <Button variant="outline" className="w-full">{t('work.forOrganizations')}</Button>
                  </div>
                </Card>
              </div>
            </TabsContent>

            <TabsContent value="stories" className="mt-6">
              <SuccessStories />
            </TabsContent>
          </Tabs>
        </GlassMorphism>
        <QuickCreateDialog open={jobDialogOpen} onOpenChange={setJobDialogOpen} type="job" onCreated={retry} />
      </main>
    </div>
  );
};

export default Work;
