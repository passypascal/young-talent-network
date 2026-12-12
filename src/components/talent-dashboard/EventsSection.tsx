import React from 'react';
import { Calendar, CalendarPlus } from 'lucide-react';
import SectionCard from './SectionCard';
import { useDashboardT } from '@/i18n/dashboard';
import type { TalentDashboardData } from '@/hooks/useTalentDashboard';

const EventsSection: React.FC<{ data: TalentDashboardData }> = ({ data }) => {
  const { td, formatDate, status } = useDashboardT();
  const attending = data.attending.map((a) => ({ id: a.id, title: a.events?.title ?? '—', subtitle: a.events?.location ?? undefined, meta: formatDate(a.events?.start_date), badge: status(a.status), to: '/events' }));
  const organized = data.organized.map((e) => ({ id: e.id, title: e.title, subtitle: e.location ?? undefined, meta: formatDate(e.start_date), to: '/events' }));
  return (
    <div className="space-y-4">
      <SectionCard title={td('attending')} icon={Calendar} rows={attending} emptyTitle={td('noAttending')} emptyDescription={td('noAttendingDesc')} action={{ label: td('browseEvents'), to: '/events' }} />
      <SectionCard title={td('organized')} icon={CalendarPlus} rows={organized} emptyTitle={td('noOrganized')} action={{ label: td('browseEvents'), to: '/events' }} />
    </div>
  );
};

export default EventsSection;
