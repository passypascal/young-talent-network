import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ChevronDown, History } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import DataState from '@/components/DataState';
import DeclarationBadge from '@/components/work/DeclarationBadge';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useWorkT } from '@/i18n/work';
import { fetchParties, useVerificationQueue } from '@/hooks/useWork';

const db = supabase as any;
const FILTERS = ['pending', 'unknown', 'contested', 'all'] as const;
type Filter = typeof FILTERS[number];

const HistoryList: React.FC<{ id: string }> = ({ id }) => {
  const { tw, formatDateTime } = useWorkT();
  const history = useQuery({
    queryKey: ['work-verification-history', id],
    queryFn: async () => {
      const { data, error } = await db.from('cv_verification_events').select('*').eq('verification_id', id).order('created_at', { ascending: true });
      if (error) throw error;
      const names = await fetchParties((data ?? []).map((e: any) => e.actor_id));
      return (data ?? []).map((e: any) => ({ ...e, actor: names[e.actor_id]?.name }));
    },
  });
  return (
    <DataState loading={history.isLoading} error={history.isError ? 'error' : null} onRetry={() => void history.refetch()} empty={history.data?.length === 0} emptyTitle={tw('adNoHistory')} className="py-4">
      <ol className="space-y-2 border-l pl-4">{(history.data ?? []).map((e: any) => (
        <li key={e.id} className="text-sm">
          <p><span className="font-medium">{tw(`ev.${e.action}`)}</span> · {tw(`role.${e.actor_role}`)}{e.actor ? ` (${e.actor})` : ''}</p>
          <p className="text-xs text-muted-foreground">{formatDateTime(e.created_at)}{e.note ? ` — ${e.note}` : ''}</p>
        </li>
      ))}</ol>
    </DataState>
  );
};

/** Declarations waiting for a confirmation. scope "org": requests sent to this organisation; "admin": every request, for the YAT team. */
const VerificationQueue: React.FC<{ scope: 'org' | 'admin'; canDecide: boolean }> = ({ scope, canDecide }) => {
  const { tw, formatDate } = useWorkT();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const queue = useVerificationQueue(scope, true);
  const [filter, setFilter] = useState<Filter>('pending');
  const [openHistory, setOpenHistory] = useState<string | null>(null);
  const [refusing, setRefusing] = useState<any | null>(null);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState<string | null>(null);

  const decide = async (row: any, approve: boolean, why = '') => {
    if (approve && !window.confirm(tw('confirmApprove', { name: row.talent_name, title: row.title ?? '' }))) return;
    setBusy(row.id);
    const { error } = await db.rpc('decide_cv_verification', { _id: row.id, _approve: approve, _reason: why });
    setBusy(null);
    if (error) return toast({ title: tw('saveError'), description: error.message, variant: 'destructive' });
    toast({ title: tw('decided') });
    setRefusing(null); setReason('');
    await queryClient.invalidateQueries({ queryKey: ['work-verification-queue', scope] });
    await queryClient.invalidateQueries({ queryKey: ['work-verification-history', row.id] });
  };

  const all = queue.data ?? [];
  const rows = all.filter((r) => filter === 'all' ? true : filter === 'pending' ? r.status === 'pending' : filter === 'unknown' ? !r.organization_user_id && r.status === 'pending' : !!r.contested_at);
  const filters = scope === 'admin' ? FILTERS : (['pending', 'all'] as const);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2" role="group" aria-label={tw('adQueue')}>
        {filters.map((f) => <Button key={f} size="sm" variant={filter === f ? 'default' : 'outline'} aria-pressed={filter === f} onClick={() => setFilter(f)}>{tw(`vf.${f}`)}</Button>)}
      </div>
      <DataState loading={queue.isLoading} error={queue.isError ? 'error' : null} errorDescription={(queue.error as any)?.message} onRetry={() => void queue.refetch()}
        empty={!queue.isLoading && !queue.isError && rows.length === 0} emptyTitle={tw('vqNone')}>
        <ul className="space-y-3">{rows.map((row) => {
          const decidable = canDecide && row.status === 'pending' && (scope === 'admin' || !row.contested_at);
          return (
            <li key={row.id}><Card><CardContent className="space-y-2 p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-sm text-muted-foreground">{tw('declaredBy')} <Link to={`/talent/${row.talent_id}`} className="font-medium text-foreground hover:underline">{row.talent_name}</Link> · {tw(`it.${row.item_type}`)}</p>
                  <p className="font-semibold">{row.title ?? tw('itemRemoved')}</p>
                  <p className="text-xs text-muted-foreground">{[row.organization_name, row.period, tw('askedOn', { date: formatDate(row.created_at) })].filter(Boolean).join(' · ')}</p>
                </div>
                <div className="flex flex-wrap gap-1">
                  {!row.organization_user_id && <Badge variant="outline">{tw('vf.unknown')}</Badge>}
                  {row.contested_at && <Badge variant="outline" className="border-destructive/40 text-destructive">{tw('vf.contested')}</Badge>}
                </div>
              </div>
              <DeclarationBadge verification={row} details />
              {row.contest_note && <p className="rounded-md bg-muted/60 p-2 text-sm">{tw('contestNote', { note: row.contest_note })}</p>}
              <div className="flex flex-wrap gap-2">
                {decidable && <>
                  <Button size="sm" disabled={busy === row.id} onClick={() => void decide(row, true)}>{tw('approve')}</Button>
                  <Button size="sm" variant="outline" disabled={busy === row.id} onClick={() => { setReason(''); setRefusing(row); }}>{tw('refuse')}</Button>
                </>}
                <Button size="sm" variant="ghost" aria-expanded={openHistory === row.id} onClick={() => setOpenHistory(openHistory === row.id ? null : row.id)} className="gap-1"><History className="h-4 w-4" />{tw('adHistory')}<ChevronDown className={`h-4 w-4 transition-transform ${openHistory === row.id ? 'rotate-180' : ''}`} /></Button>
              </div>
              {openHistory === row.id && <HistoryList id={row.id} />}
            </CardContent></Card></li>
          );
        })}</ul>
      </DataState>

      <Dialog open={!!refusing} onOpenChange={(open) => !open && setRefusing(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader><DialogTitle>{tw('refuse')}</DialogTitle><DialogDescription>{tw('refuseHint')}</DialogDescription></DialogHeader>
          <div className="space-y-1"><Label htmlFor="refuse-reason">{tw('refuseReason')}</Label><Textarea id="refuse-reason" rows={3} maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} /></div>
          <DialogFooter><Button variant="outline" onClick={() => setRefusing(null)}>{tw('cancel')}</Button><Button variant="destructive" disabled={!reason.trim() || busy === refusing?.id} onClick={() => refusing && void decide(refusing, false, reason)}>{tw('refuse')}</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default VerificationQueue;
