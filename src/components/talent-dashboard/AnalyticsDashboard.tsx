import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Briefcase, Calendar, GraduationCap, Users } from 'lucide-react';
import { useDashboardT } from '@/i18n/dashboard';
import type { TalentDashboardData } from '@/hooks/useTalentDashboard';

/** Counts read from the member's own rows; a real zero is shown as 0. */
const AnalyticsDashboard: React.FC<{ data: TalentDashboardData }> = ({ data }) => {
  const { td } = useDashboardT();
  const stats = [
    { label: td('statConnections'), value: data.connectionsCount, icon: Users },
    { label: td('statApplications'), value: data.jobApplications.length + data.missionApplications.length, icon: Briefcase },
    { label: td('statCourses'), value: data.enrollments.length, icon: GraduationCap },
    { label: td('statEvents'), value: data.attending.length, icon: Calendar },
  ];
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
      {stats.map((stat) => (
        <Card key={stat.label}>
          <CardContent className="flex items-center justify-between p-4">
            <div>
              <p className="text-xs text-muted-foreground">{stat.label}</p>
              <p className="text-2xl font-bold text-foreground">{stat.value}</p>
            </div>
            <stat.icon className="h-7 w-7 text-primary" aria-hidden="true" />
          </CardContent>
        </Card>
      ))}
    </div>
  );
};

export default AnalyticsDashboard;
