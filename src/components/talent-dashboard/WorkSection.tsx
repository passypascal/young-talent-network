import React from 'react';
import { Briefcase, Send } from 'lucide-react';
import SectionCard from './SectionCard';
import { useDashboardT } from '@/i18n/dashboard';
import type { TalentDashboardData } from '@/hooks/useTalentDashboard';

const WorkSection: React.FC<{ data: TalentDashboardData }> = ({ data }) => {
  const { td, formatDate, status } = useDashboardT();
  const applications = [
    ...data.jobApplications.map((a) => ({ id: `job-${a.id}`, created_at: a.created_at, title: a.job_postings?.title ?? td('job'), subtitle: [td('job'), a.job_postings?.location].filter(Boolean).join(' · '), badge: status(a.status), to: '/work/cv?tab=tracking' })),
    ...data.missionApplications.map((a) => ({ id: `mission-${a.id}`, created_at: a.created_at, title: a.talent_requests?.title ?? td('mission'), subtitle: td('mission'), badge: status(a.status), to: '/talent-marketplace' })),
  ].sort((a, b) => String(b.created_at).localeCompare(String(a.created_at))).map((a) => ({ ...a, meta: formatDate(a.created_at) }));
  const experiences = data.experiences.map((e) => ({
    id: e.id, title: e.title, subtitle: [e.organization, e.city, e.country].filter(Boolean).join(' · '),
    meta: [formatDate(e.start_date), e.is_current ? td('current') : formatDate(e.end_date)].filter(Boolean).join(' – '),
  }));
  return (
    <div className="space-y-4">
      <SectionCard title={td('myApplications')} icon={Send} rows={applications} emptyTitle={td('noApplications')} emptyDescription={td('noApplicationsDesc')} action={{ label: td('browseJobs'), to: '/work' }} />
      <SectionCard title={td('experience')} icon={Briefcase} rows={experiences} emptyTitle={td('noExperience')} action={{ label: td('manageOnProfile'), to: '/work/cv' }} />
    </div>
  );
};

export default WorkSection;
