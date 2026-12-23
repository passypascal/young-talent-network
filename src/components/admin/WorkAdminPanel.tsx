import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Building2, Flag, ShieldCheck } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import DataState from '@/components/DataState';
import VerificationQueue from '@/components/work/VerificationQueue';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useWorkT } from '@/i18n/work';

const PAGE = 20;

/** YAT Work administration: declarations to check, verified directory of organisations, decision history. Admin only (enforced by the database). */
const WorkAdminPanel: React.FC<{ adminId: string }> = ({ adminId }) => {
  const { tw } = useWorkT();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [input, setInput] = useState('');
  const [term, setTerm] = useState('');
  const [page, setPage] = useState(0);
  useEffect(() => { const timer = window.setTimeout(() => { setTerm(input.trim()); setPage(0); }, 350); return () => window.clearTimeout(timer); }, [input]);

  const orgs = useQuery({
    queryKey: ['work-admin-orgs', term, page],
    queryFn: async () => {
      let query = supabase.from('profiles').select('id, name, city, country', { count: 'exact' }).eq('user_type', 'organization').order('name').order('id').range(page * PAGE, page * PAGE + PAGE - 1);
      if (term) query = query.ilike('name', `%${term.replace(/[%_]/g, '')}%`);
      const { data, error, count } = await query;
      if (error) throw error;
      const ids = (data ?? []).map((o) => o.id);
      const badges = ids.length ? await supabase.from('profile_badges').select('user_id').eq('badge_type', 'organization').in('user_id', ids) : { data: [], error: null };
      if (badges.error) throw badges.error;
      const verified = new Set((badges.data ?? []).map((b: any) => b.user_id));
      return { rows: (data ?? []).map((o) => ({ ...o, verified: verified.has(o.id) })), count: count ?? 0 };
    },
  });

  const toggle = async (org: any) => {
    if (!window.confirm(tw(org.verified ? 'adConfirmRemove' : 'adConfirmAdd', { name: org.name }))) return;
    const { error } = org.verified
      ? await supabase.from('profile_badges').delete().eq('user_id', org.id).eq('badge_type', 'organization')
      : await supabase.from('profile_badges').insert({ user_id: org.id, badge_type: 'organization', granted_by: adminId });
    if (error) return toast({ title: tw('saveError'), description: error.message, variant: 'destructive' });
    toast({ title: tw('saved') });
    await queryClient.invalidateQueries({ queryKey: ['work-admin-orgs'] });
  };

  const data = orgs.data;
  const pages = Math.max(1, Math.ceil((data?.count ?? 0) / PAGE));
  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="pb-3"><CardTitle className="flex items-center gap-2 text-base"><ShieldCheck className="h-4 w-4 text-primary" />{tw('adQueue')}</CardTitle><CardDescription>{tw('adQueueDesc')}</CardDescription></CardHeader>
        <CardContent><VerificationQueue scope="admin" canDecide /></CardContent>
      </Card>
      <Card>
        <CardHeader className="pb-3"><CardTitle className="flex items-center gap-2 text-base"><Building2 className="h-4 w-4 text-primary" />{tw('adOrgs')}</CardTitle><CardDescription>{tw('adOrgsDesc')}</CardDescription></CardHeader>
        <CardContent className="space-y-3">
          <div className="max-w-sm space-y-1"><Label htmlFor="admin-org-search">{tw('searchOrgAll')}</Label><Input id="admin-org-search" value={input} onChange={(e) => setInput(e.target.value)} /></div>
          <DataState loading={orgs.isLoading} error={orgs.isError ? 'error' : null} onRetry={() => void orgs.refetch()} empty={!orgs.isLoading && !orgs.isError && data?.rows.length === 0} emptyTitle={tw('adNoOrgs')} className="py-6">
            <ul className="divide-y divide-border">{(data?.rows ?? []).map((org) => (
              <li key={org.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                <div className="min-w-0"><Link to={`/organization/${org.id}`} className="font-medium hover:underline">{org.name || '—'}</Link><p className="text-xs text-muted-foreground">{[org.city, org.country].filter(Boolean).join(', ')}</p></div>
                <div className="flex items-center gap-2">
                  {org.verified && <Badge variant="outline" className="border-primary/40 text-primary">{tw('verifiedOrg')}</Badge>}
                  <Button size="sm" variant="outline" onClick={() => void toggle(org)}>{org.verified ? tw('adRemoveDirectory') : tw('adAddDirectory')}</Button>
                </div>
              </li>
            ))}</ul>
            {pages > 1 && <div className="flex items-center justify-center gap-3 pt-2">
              <Button size="sm" variant="outline" disabled={page === 0} onClick={() => setPage(page - 1)}>{tw('prev')}</Button>
              <span className="text-sm text-muted-foreground">{page + 1} / {pages}</span>
              <Button size="sm" variant="outline" disabled={page + 1 >= pages} onClick={() => setPage(page + 1)}>{tw('next')}</Button>
            </div>}
          </DataState>
        </CardContent>
      </Card>
      <Card><CardContent className="flex items-start gap-3 p-4 text-sm"><Flag className="mt-0.5 h-4 w-4 shrink-0 text-primary" /><p>{tw('adReports')}</p></CardContent></Card>
    </div>
  );
};

export default WorkAdminPanel;
