import React from 'react';
import { BookOpen, GraduationCap } from 'lucide-react';
import SectionCard from './SectionCard';
import { useDashboardT } from '@/i18n/dashboard';
import type { TalentDashboardData } from '@/hooks/useTalentDashboard';

const LearningsSection: React.FC<{ data: TalentDashboardData }> = ({ data }) => {
  const { td, formatDate } = useDashboardT();
  const followed = data.enrollments.map((e) => ({
    id: e.id, title: e.courses?.title ?? '—', subtitle: [e.courses?.category, e.courses?.level].filter(Boolean).join(' · '),
    meta: formatDate(e.enrolled_at), badge: e.completed ? td('completed') : `${td('progress')} ${e.progress ?? 0}%`, progress: e.progress ?? 0, to: '/learning',
  }));
  const taught = data.teaching.map((c) => ({ id: c.id, title: c.title, subtitle: [c.category, c.level].filter(Boolean).join(' · '), meta: formatDate(c.created_at), to: '/learning' }));
  return (
    <div className="space-y-4">
      <SectionCard title={td('myCourses')} icon={GraduationCap} rows={followed} emptyTitle={td('noCourses')} emptyDescription={td('noCoursesDesc')} action={{ label: td('browseCourses'), to: '/learning' }} />
      <SectionCard title={td('teaching')} icon={BookOpen} rows={taught} emptyTitle={td('noTeaching')} action={{ label: td('browseCourses'), to: '/learning' }} />
    </div>
  );
};

export default LearningsSection;
