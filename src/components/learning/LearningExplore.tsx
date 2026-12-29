import {MediaReferenceList} from '@/components/media/MediaServiceLinks';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, BookOpen, Clock, GraduationCap, Loader2, Search, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import DataState from '@/components/DataState';
import { QuickCreateDialog } from '@/components/create/QuickCreateDialog';
import { supabase } from '@/integrations/supabase/client';
import { useLanguage } from '@/i18n/LanguageContext';
import { useToast } from '@/hooks/use-toast';

interface LearningExploreProps {
  onBack: () => void;
}

interface Course {
  id: string;
  title: string;
  description: string | null;
  category: string | null;
  level: string | null;
  duration_hours: number | null;
  price: number | null;
  thumbnail_url: string | null;
  instructor_id: string;
  media_ids?: string[];
  instructorName: string | null;
}

const LearningExplore: React.FC<LearningExploreProps> = ({ onBack }) => {
  const { t, language } = useLanguage();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedLevel, setSelectedLevel] = useState('all');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [revision, setRevision] = useState(0);
  const [courseDialogOpen, setCourseDialogOpen] = useState(false);
  const [enrollingId, setEnrollingId] = useState<string | null>(null);
  const [enrolledIds, setEnrolledIds] = useState<Set<string>>(new Set());
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);

  const retry = useCallback(() => setRevision((value) => value + 1), []);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const { data: courseRows, error: courseError } = await supabase
          .from('courses')
          .select('id,title,description,category,level,duration_hours,price,thumbnail_url,instructor_id,media_ids')
          .order('created_at', { ascending: false })
          .limit(100);
        if (courseError) throw courseError;

        const rows = courseRows ?? [];
        const instructorIds = [...new Set(rows.map((course) => course.instructor_id))];
        const [{ data: instructors, error: instructorError }, { data: { user } }] = await Promise.all([
          instructorIds.length
            ? supabase.from('profiles').select('id,name').in('id', instructorIds)
            : Promise.resolve({ data: [], error: null }),
          supabase.auth.getUser(),
        ]);
        if (instructorError) console.error('Unable to load instructor names', instructorError);

        let ownEnrollments: { course_id: string }[] = [];
        if (user) {
          const { data, error: enrollmentError } = await supabase
            .from('course_enrollments')
            .select('course_id')
            .eq('student_id', user.id);
          if (!enrollmentError) ownEnrollments = data ?? [];
        }
        if (!active) return;

        const names = new Map((instructors ?? []).map((profile) => [profile.id, profile.name]));
        setCourses(rows.map((course) => ({ ...course, instructorName: names.get(course.instructor_id) ?? null })));
        setCurrentUserId(user?.id ?? null);
        setEnrolledIds(new Set(ownEnrollments.map((enrollment) => enrollment.course_id)));
      } catch (loadError) {
        if (!active) return;
        console.error('Unable to load courses', loadError);
        setCourses([]);
        setError(loadError instanceof Error ? loadError.message : 'Unable to load courses');
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => { active = false; };
  }, [revision]);

  const categories = useMemo(
    () => [...new Set(courses.map((course) => course.category).filter((category): category is string => Boolean(category)))].sort(),
    [courses],
  );

  const filteredCourses = useMemo(() => {
    const search = searchTerm.trim().toLocaleLowerCase();
    return courses.filter((course) => {
      if (selectedLevel !== 'all' && course.level !== selectedLevel) return false;
      if (selectedCategory !== 'all' && course.category !== selectedCategory) return false;
      if (!search) return true;
      return [course.title, course.description, course.category, course.instructorName]
        .filter(Boolean)
        .some((value) => value!.toLocaleLowerCase().includes(search));
    });
  }, [courses, searchTerm, selectedCategory, selectedLevel]);

  const hasFilters = Boolean(searchTerm.trim()) || selectedLevel !== 'all' || selectedCategory !== 'all';
  const resetFilters = () => {
    setSearchTerm('');
    setSelectedLevel('all');
    setSelectedCategory('all');
  };

  const enroll = async (courseId: string) => {
    if (enrollingId) return;
    setEnrollingId(courseId);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        navigate('/auth');
        return;
      }
      if (!window.confirm(t('learning.confirmEnrollment'))) return;
      const { error: insertError } = await supabase.from('course_enrollments').insert({ course_id: courseId, student_id: user.id });
      if (insertError) {
        if (insertError.code === '23505') {
          setEnrolledIds((current) => new Set(current).add(courseId));
          toast({ title: t('learning.alreadyEnrolled') });
          return;
        }
        throw insertError;
      }
      setEnrolledIds((current) => new Set(current).add(courseId));
      toast({ title: t('learning.enrolled') });
    } catch (enrollError) {
      toast({
        title: t('learning.enrollmentFailed'),
        description: enrollError instanceof Error ? enrollError.message : undefined,
        variant: 'destructive',
      });
    } finally {
      setEnrollingId(null);
    }
  };

  const emptyAction = hasFilters ? (
    <Button variant="outline" onClick={resetFilters}>{t('learning.resetFilters')}</Button>
  ) : (
    <Button onClick={() => setCourseDialogOpen(true)}>{t('learning.createCourse')}</Button>
  );

  return (
    <div>
      <div className="mb-6 flex items-center gap-2">
        <Button variant="ghost" size="icon" onClick={onBack} aria-label={t('common.back')}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <GraduationCap className="h-6 w-6" />
        <h1 className="text-2xl font-bold">{t('learning.exploreCourses')}</h1>
      </div>

      <div className="relative mb-6">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          className="pl-10"
          placeholder={t('learning.searchPlaceholder')}
          value={searchTerm}
          onChange={(event) => setSearchTerm(event.target.value)}
        />
      </div>

      {categories.length > 0 && (
        <div className="mb-6">
          <h2 className="mb-3 text-lg font-semibold">{t('learning.categoriesTab')}</h2>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant={selectedCategory === 'all' ? 'default' : 'outline'} onClick={() => setSelectedCategory('all')}>
              {t('learning.allCategories')}
            </Button>
            {categories.map((category) => (
              <Button key={category} size="sm" variant={selectedCategory === category ? 'default' : 'outline'} onClick={() => setSelectedCategory(category)}>
                {category}
              </Button>
            ))}
          </div>
        </div>
      )}

      <Tabs value={selectedLevel} onValueChange={setSelectedLevel} className="mb-6">
        <TabsList className="h-auto flex-wrap">
          <TabsTrigger value="all">{t('learning.allLevels')}</TabsTrigger>
          <TabsTrigger value="beginner">{t('learning.beginner')}</TabsTrigger>
          <TabsTrigger value="intermediate">{t('learning.intermediate')}</TabsTrigger>
          <TabsTrigger value="advanced">{t('learning.advanced')}</TabsTrigger>
          <TabsTrigger value="all-levels">{t('learning.allLevels')}</TabsTrigger>
        </TabsList>
      </Tabs>

      <DataState
        loading={loading}
        error={error}
        empty={!loading && !error && filteredCourses.length === 0}
        emptyTitle={hasFilters ? t('learning.noMatchingCourses') : t('learning.noCourses')}
        emptyDescription={hasFilters ? t('learning.noMatchingDescription') : t('learning.noCoursesDescription')}
        onRetry={retry}
        action={emptyAction}
      >
        {!loading && !error && filteredCourses.length > 0 && (
          <>
            <p className="mb-4 text-sm text-muted-foreground">{t('learning.realResults', { count: String(filteredCourses.length) })}</p>
            <div className="space-y-4">
              {filteredCourses.map((course) => {
                const isInstructor = currentUserId === course.instructor_id;
                const isEnrolled = enrolledIds.has(course.id);
                return (
                  <Card key={course.id} className="overflow-hidden">
                    <div className="md:flex">
                      {course.thumbnail_url && (
                        <img src={course.thumbnail_url} alt="" className="h-44 w-full object-cover md:h-auto md:w-56" />
                      )}
                      <div className="flex-1 p-4">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <h3 className="text-lg font-bold">{course.title}</h3>
                            <p className="text-sm text-muted-foreground">
                              {course.instructorName || t('learning.instructorUnavailable')}
                            </p>
                          </div>
                          <div className="text-lg font-bold text-primary">
                            {Number(course.price) > 0
                              ? new Intl.NumberFormat(language, { style: 'currency', currency: 'EUR' }).format(Number(course.price))
                              : t('learning.free')}
                          </div>
                        </div>

                        <div className="mt-3 flex flex-wrap gap-2">
                          {course.category && <Badge variant="outline">{course.category}</Badge>}
                          {course.level && <Badge variant="secondary">{t(`learning.level.${course.level}`)}</Badge>}
                        </div>
                        <MediaReferenceList ids={course.media_ids}/>{course.description && <p className="mt-3 line-clamp-3 text-sm text-muted-foreground">{course.description}</p>}
                        {course.duration_hours != null && (
                          <div className="mt-3 flex items-center gap-1 text-sm text-muted-foreground">
                            <Clock className="h-4 w-4" />{t('learning.durationHours', { count: String(course.duration_hours) })}
                          </div>
                        )}

                        <Button
                          className="mt-4 gap-2"
                          disabled={isInstructor || isEnrolled || enrollingId === course.id}
                          onClick={() => void enroll(course.id)}
                        >
                          {enrollingId === course.id ? <Loader2 className="h-4 w-4 animate-spin" /> : isEnrolled ? <BookOpen className="h-4 w-4" /> : <Users className="h-4 w-4" />}
                          {isInstructor ? t('learning.myCourse') : isEnrolled ? t('learning.enrolled') : t('learning.enroll')}
                        </Button>
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          </>
        )}
      </DataState>

      <QuickCreateDialog open={courseDialogOpen} onOpenChange={setCourseDialogOpen} type="course" onCreated={retry} />
    </div>
  );
};

export default LearningExplore;
