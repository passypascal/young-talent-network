import React from 'react';
import { Link } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { Settings } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ProfileSettings } from '@/components/profile/ProfileSettings';
import NotificationPreferences from '@/components/NotificationPreferences';
import { YatServicesManager } from '@/components/profile/YatServicesManager';
import { useDashboardT } from '@/i18n/dashboard';

interface Props { profile: { id: string; name: string; location?: string | null; city?: string | null; country?: string | null } }

/** Private account settings: location, password, notifications and visibility per service. */
const SettingsSection: React.FC<Props> = ({ profile }) => {
  const { td } = useDashboardT();
  const qc = useQueryClient();
  return (
    <div className="space-y-6">
      <ProfileSettings profile={profile} onUpdate={() => qc.invalidateQueries({ queryKey: ['talent-dashboard', profile.id] })} />
      <Card><CardContent className="p-6"><NotificationPreferences userId={profile.id} /></CardContent></Card>
      <YatServicesManager />
      <Button asChild variant="outline" className="gap-2"><Link to="/settings"><Settings className="h-4 w-4" aria-hidden="true" />{td('allSettings')}</Link></Button>
    </div>
  );
};

export default SettingsSection;
