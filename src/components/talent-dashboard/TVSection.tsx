import React from 'react';
import { Tv } from 'lucide-react';
import SectionCard from './SectionCard';
import { useDashboardT } from '@/i18n/dashboard';
import type { TalentDashboardData } from '@/hooks/useTalentDashboard';

const TVSection: React.FC<{ data: TalentDashboardData }> = ({ data }) => {
  const { td, formatDate } = useDashboardT();
  const rows = data.videos.map((v) => ({ id: v.id, title: v.title || td('myVideos'), meta: formatDate(v.created_at), to: '/profile' }));
  return <SectionCard title={td('myVideos')} icon={Tv} rows={rows} emptyTitle={td('noVideos')} emptyDescription={td('noVideosDesc')} action={{ label: td('manageOnProfile'), to: '/profile' }} />;
};

export default TVSection;
