import AdBanner from '@/components/AdBanner';
import React, { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { GraduationCap, Brain, Palette, BookOpen, Globe, MapPin, Users, TrendingUp, Loader2, RefreshCw } from 'lucide-react';
import GlassMorphism from '@/components/GlassMorphism';
import LearningExplore from '@/components/learning/LearningExplore';
import LearningCreate from '@/components/learning/LearningCreate';
import { categories } from '@/components/learning/data/categories';
import { useLanguage } from '@/i18n/LanguageContext';
import { useServiceStats } from '@/hooks/useServiceStats';
import { QuickCreateDialog } from '@/components/create/QuickCreateDialog';

const Learning: React.FC = () => {
  const { t, language } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();
  const path = searchParams.get('path') || '';
  const [activeTab, setActiveTab] = useState('overview');
  const [courseDialogOpen, setCourseDialogOpen] = useState(false);
  const { metrics, retry, hasErrors } = useServiceStats('learning');

  const handleBack = () => { setSearchParams({}); setActiveTab('overview'); };

  const stats = [
    { key: 'availableCourses', label: t('learning.availableCourses'), icon: BookOpen },
    { key: 'activeLearners', label: t('learning.activeLearners'), icon: Users },
    { key: 'instructors', label: t('learning.instructors'), icon: GraduationCap },
    { key: 'successRate', label: t('learning.successRate'), icon: TrendingUp },
  ];

  const metricValue = (key: string) => {
    const metric = metrics[key];
    if (!metric || metric.status === 'loading') return <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" aria-label={t('common.loading')} />;
    if (metric.status === 'unavailable') return <span className="text-sm font-medium text-muted-foreground">{t('common.unavailable')}</span>;
    return <>{new Intl.NumberFormat(language).format(metric.value)}{metric.suffix || ''}</>;
  };

  const learningModes = [
    { title: t('learning.trainings'), desc: t('learning.trainingsDesc'), icon: Brain, color: 'text-violet-500' },
    { title: t('learning.seminars'), desc: t('learning.seminarsDesc'), icon: GraduationCap, color: 'text-blue-500' },
    { title: t('learning.masterclasses'), desc: t('learning.masterclassesDesc'), icon: Palette, color: 'text-pink-500' },
    { title: t('learning.lectures'), desc: t('learning.lecturesDesc'), icon: BookOpen, color: 'text-emerald-500' },
  ];

  if (path === 'explore' || path === 'create') {
    return (
      <div className="min-h-screen bg-gradient-to-b from-blue-50 to-purple-50">
        <main className="container mx-auto px-4 py-12">
        <AdBanner placement="banner" className="mb-4" />
          <GlassMorphism className="p-6">
            {path === 'explore' ? <LearningExplore onBack={handleBack} /> : <LearningCreate onBack={handleBack} />}
          </GlassMorphism>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50 via-purple-50 to-pink-50">
      <main className="container mx-auto px-4 py-12">
        <GlassMorphism className="p-6">
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-3">
              <GraduationCap className="h-8 w-8 text-violet-600" />
              <div>
                <h1 className="text-3xl font-bold bg-gradient-to-r from-violet-600 to-pink-600 bg-clip-text text-transparent">{t('learning.title')}</h1>
                <p className="text-muted-foreground">{t('learning.subtitle')}</p>
              </div>
            </div>
            <div className="flex gap-2">
              <Button onClick={() => setSearchParams({ path: 'explore' })}>{t('learning.exploreCourses')}</Button>
              <Button variant="outline" onClick={() => setSearchParams({ path: 'create' })}>{t('learning.createCourse')}</Button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
            {stats.map((stat) => (
              <Card key={stat.key} className="p-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm text-muted-foreground">{stat.label}</p>
                    <div className="mt-1 min-h-8 text-2xl font-bold">{metricValue(stat.key)}</div>
                  </div>
                  <stat.icon className="h-8 w-8 text-primary" />
                </div>
              </Card>
            ))}
          </div>

          {hasErrors && (
            <Button type="button" variant="outline" size="sm" onClick={retry} className="mb-6 gap-2">
              <RefreshCw className="h-4 w-4" />{t('common.retry')}
            </Button>
          )}

          {metrics.availableCourses?.status === 'value' && metrics.availableCourses.value === 0 && (
            <Card className="mb-8 p-6 text-center">
              <BookOpen className="mx-auto mb-3 h-8 w-8 text-muted-foreground" />
              <h2 className="text-lg font-semibold">{t('learning.noCourses')}</h2>
              <p className="mx-auto mt-1 max-w-xl text-sm text-muted-foreground">{t('learning.noCoursesDescription')}</p>
              <Button className="mt-4" onClick={() => setCourseDialogOpen(true)}>{t('learning.createCourse')}</Button>
            </Card>
          )}

          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="overview">{t('learning.overview')}</TabsTrigger>
              <TabsTrigger value="types">{t('learning.trainingTypes')}</TabsTrigger>
              <TabsTrigger value="categories">{t('learning.categoriesTab')}</TabsTrigger>
              <TabsTrigger value="modes">{t('learning.learningModes')}</TabsTrigger>
            </TabsList>

            <TabsContent value="overview" className="space-y-6 mt-6">
              <div className="text-center mb-6">
                <h2 className="text-2xl font-bold mb-2">{t('learning.developSkills')}</h2>
                <p className="text-muted-foreground max-w-3xl mx-auto">{t('learning.developDesc')}</p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Card className="p-6 hover:shadow-lg transition-shadow cursor-pointer" onClick={() => setSearchParams({ path: 'explore' })}>
                  <div className="text-center">
                    <div className="inline-block p-4 bg-violet-100 rounded-full mb-4"><Brain className="h-12 w-12 text-violet-600" /></div>
                    <h3 className="text-xl font-bold mb-2">{t('learning.exploreTrainings')}</h3>
                    <p className="text-muted-foreground mb-4">{t('learning.exploreDesc')}</p>
                    <Button className="w-full">{t('learning.findCourses')}</Button>
                  </div>
                </Card>
                <Card className="p-6 hover:shadow-lg transition-shadow cursor-pointer" onClick={() => setSearchParams({ path: 'create' })}>
                  <div className="text-center">
                    <div className="inline-block p-4 bg-pink-100 rounded-full mb-4"><GraduationCap className="h-12 w-12 text-pink-600" /></div>
                    <h3 className="text-xl font-bold mb-2">{t('learning.shareExpertise')}</h3>
                    <p className="text-muted-foreground mb-4">{t('learning.shareDesc')}</p>
                    <Button variant="outline" className="w-full">{t('learning.createCourse')}</Button>
                  </div>
                </Card>
              </div>
            </TabsContent>

            <TabsContent value="types" className="mt-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {learningModes.map((mode, i) => (
                  <Card key={i} className="p-5 hover:shadow-md transition-shadow">
                    <div className="flex items-start gap-4">
                      <div className="p-3 bg-muted rounded-lg"><mode.icon className={`h-8 w-8 ${mode.color}`} /></div>
                      <div>
                        <h3 className="text-lg font-semibold">{mode.title}</h3>
                        <p className="text-sm text-muted-foreground">{mode.desc}</p>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            </TabsContent>

            <TabsContent value="categories" className="mt-6">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {categories.map((category) => (
                  <Card key={category.id} className="p-4 text-center hover:shadow-md transition-shadow cursor-pointer"
                    onClick={() => setSearchParams({ path: 'explore', category: category.name.toLowerCase() })}>
                    <div className="text-3xl mb-2">{category.icon}</div>
                    <h3 className="font-medium">{category.name}</h3>
                    <p className="text-xs text-muted-foreground mt-1">{category.subcategories.length} {t('learning.subcategories')}</p>
                  </Card>
                ))}
              </div>
            </TabsContent>

            <TabsContent value="modes" className="mt-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Card className="p-5">
                  <div className="flex items-start gap-4">
                    <Globe className="h-10 w-10 text-blue-500 shrink-0" />
                    <div>
                      <h3 className="text-lg font-semibold">{t('learning.remoteLearning')}</h3>
                      <p className="text-sm text-muted-foreground italic mb-2">{t('learning.remoteDesc')}</p>
                      <div className="text-sm space-y-1">
                        <p>{t('learning.privateSessions')}</p>
                        <p>{t('learning.groupExp')}</p>
                      </div>
                    </div>
                  </div>
                </Card>
                <Card className="p-5">
                  <div className="flex items-start gap-4">
                    <MapPin className="h-10 w-10 text-emerald-500 shrink-0" />
                    <div>
                      <h3 className="text-lg font-semibold">{t('learning.inPerson')}</h3>
                      <p className="text-sm text-muted-foreground italic mb-2">{t('learning.inPersonDesc')}</p>
                      <div className="text-sm space-y-1">
                        <p>{t('learning.privateSessions')}</p>
                        <p>{t('learning.groupExp')}</p>
                      </div>
                    </div>
                  </div>
                </Card>
              </div>
            </TabsContent>
          </Tabs>
        </GlassMorphism>
        <QuickCreateDialog open={courseDialogOpen} onOpenChange={setCourseDialogOpen} type="course" onCreated={retry} />
      </main>
    </div>
  );
};

export default Learning;
