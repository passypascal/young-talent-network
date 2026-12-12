import React, { useCallback, useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Building, MapPin, ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useLanguage } from '@/i18n/LanguageContext';
import DataState from '@/components/DataState';

interface Organization { id: string; user_id: string; company_name: string; industry: string | null; headquarters: string | null; logo_url: string | null; description: string | null; created_at: string }

const RecentOrganizations: React.FC = () => {
  const navigate = useNavigate();
  const { t } = useLanguage();
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data, error: loadError } = await supabase.from('organization_profiles').select('id,user_id,company_name,industry,headquarters,logo_url,description,created_at').order('created_at', { ascending: false }).limit(3);
      if (loadError) throw loadError;
      setOrganizations((data ?? []) as Organization[]);
    } catch (loadError) {
      setOrganizations([]);
      setError(loadError instanceof Error ? loadError.message : 'Unable to load organizations');
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { void load(); }, [load]);

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="flex items-center gap-2"><Building className="h-5 w-5" />{t('orgDisc.recentOrgs')}</CardTitle>
        <Button variant="ghost" size="sm" onClick={() => navigate('/organizations')}>{t('common.seeAll')}<ArrowRight className="ml-2 h-4 w-4" /></Button>
      </CardHeader>
      <CardContent>
        <DataState loading={loading} error={error} onRetry={() => void load()} empty={!loading && !error && organizations.length === 0} emptyTitle={t('organizations.empty')} emptyDescription={t('organizations.emptyDescription')} action={<Button variant="outline" onClick={() => navigate('/organizations')}>{t('common.seeAll')}</Button>}>
          {!loading && !error && organizations.length > 0 && <div className="grid grid-cols-1 gap-4 md:grid-cols-3">{organizations.map((organization) => (
            <Card key={organization.id} className="transition-shadow hover:shadow-md">
              <CardContent className="p-4">
                <div className="flex items-start gap-3">
                  <Avatar className="h-12 w-12"><AvatarImage src={organization.logo_url || ''} alt={organization.company_name} /><AvatarFallback>{organization.company_name.charAt(0)}</AvatarFallback></Avatar>
                  <div className="min-w-0 flex-1"><h4 className="truncate text-sm font-semibold">{organization.company_name}</h4>{organization.industry && <p className="text-xs text-primary">{organization.industry}</p>}{organization.headquarters && <div className="mt-1 flex items-center gap-1 text-xs text-muted-foreground"><MapPin className="h-3 w-3" /><span className="truncate">{organization.headquarters}</span></div>}</div>
                </div>
                {organization.description && <p className="mt-2 line-clamp-2 text-xs text-muted-foreground">{organization.description}</p>}
                <div className="mt-3 flex items-center justify-between"><Badge variant="secondary" className="text-xs">{t('common.new')}</Badge><Button size="sm" variant="outline" onClick={() => navigate(`/organization/${organization.user_id || organization.id}`)}>{t('common.view')}</Button></div>
              </CardContent>
            </Card>
          ))}</div>}
        </DataState>
      </CardContent>
    </Card>
  );
};

export default RecentOrganizations;
