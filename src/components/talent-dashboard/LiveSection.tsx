import React from 'react';
import { Radio } from 'lucide-react';
import SectionCard from './SectionCard';
import { useDashboardT } from '@/i18n/dashboard';
import type { TalentDashboardData } from '@/hooks/useTalentDashboard';

const LiveSection: React.FC<{ data: TalentDashboardData }> = ({ data }) => {
  const { td, formatDate } = useDashboardT();
  const rows = data.streams.map((s) => ({ id: s.id, title: s.title, subtitle: s.category ?? undefined, meta: formatDate(s.started_at ?? s.created_at), badge: s.is_live ? td('liveNow') : td('ended'), to: '/live' }));
  return <SectionCard title={td('myStreams')} icon={Radio} rows={rows} emptyTitle={td('noStreams')} emptyDescription={td('noStreamsDesc')} action={{ label: td('openLive'), to: '/live' }} />;
};

export default LiveSection;
