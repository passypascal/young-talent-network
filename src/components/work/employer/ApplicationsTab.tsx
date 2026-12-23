import React from 'react';
import { Link } from 'react-router-dom';
import { Card, CardContent } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import DataState from '@/components/DataState';
import { MessageButton, WorkStatusBadge } from '@/components/work/WorkContacts';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useWorkT } from '@/i18n/work';
import { EMPLOYER_APPLICATION_STATUSES } from '@/lib/workMatching';

const db = supabase as any;

/** Applications received on the employer's offers. Every status change is a decision of the employer. */
const ApplicationsTab: React.FC<{ rows: any[]; parties: Record<string, any>; onChanged: () => void }> = ({ rows, parties, onChanged }) => {
  const { tw, formatDate, status } = useWorkT();
  const { toast } = useToast();
  const change = async (id: string, next: string) => {
    const { error } = await db.rpc('set_job_application_status', { _id: id, _status: next });
    if (error) return toast({ title: tw('saveError'), description: error.message, variant: 'destructive' });
    toast({ title: tw('saved') });
    onChanged();
  };
  return (
    <DataState empty={rows.length === 0} emptyTitle={tw('appsNone')} emptyDescription={tw('appsNoneDesc')}>
      <p className="text-sm text-muted-foreground">{tw('appsNote')}</p>
      <ul className="space-y-3">{rows.map((a) => {
        const applicant = parties[a.applicant_id];
        return (
          <li key={a.id}><Card><CardContent className="space-y-2 p-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <Link to={`/talent/${a.applicant_id}`} className="font-semibold hover:underline">{applicant?.name ?? '—'}</Link>
                <p className="text-xs text-muted-foreground">{[a.job_postings?.title, formatDate(a.created_at)].filter(Boolean).join(' · ')}</p>
              </div>
              {a.status === 'withdrawn' ? <WorkStatusBadge status={a.status} /> : (
                <Select value={a.status || 'pending'} onValueChange={(v) => void change(a.id, v)}>
                  <SelectTrigger className="h-8 w-[190px] text-xs" aria-label={tw('changeStatus')}><SelectValue /></SelectTrigger>
                  <SelectContent>{EMPLOYER_APPLICATION_STATUSES.map((s) => <SelectItem key={s} value={s}>{status(s)}</SelectItem>)}</SelectContent>
                </Select>
              )}
            </div>
            {a.cover_letter && <p className="whitespace-pre-line rounded-md bg-muted/60 p-2 text-sm">{a.cover_letter}</p>}
            <MessageButton userId={a.applicant_id} />
          </CardContent></Card></li>
        );
      })}</ul>
    </DataState>
  );
};

export default ApplicationsTab;
