import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { Inbox, Loader2, Search, Send, UserPlus } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import DataState from '@/components/DataState';
import WorkContacts, { MessageButton, WorkStatusBadge, profilePath } from '@/components/work/WorkContacts';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useWorkT } from '@/i18n/work';
import { useWorkTracking, type PartyProfile } from '@/hooks/useWork';

const db = supabase as any;

const WorkTracking: React.FC<{ userId: string }> = ({ userId }) => {
  const { tw, formatDate } = useWorkT();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const tracking = useWorkTracking(userId);
  const [dialogOpen, setDialogOpen] = useState(false);
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['work-tracking', userId] });

  const withdraw = async (id: string) => {
    if (!window.confirm(tw('confirmWithdraw'))) return;
    const { error } = await db.rpc('set_job_application_status', { _id: id, _status: 'withdrawn' });
    if (error) return toast({ title: tw('saveError'), description: error.message, variant: 'destructive' });
    toast({ title: tw('saved') });
    await refresh();
  };

  const data = tracking.data;
  return (
    <DataState loading={tracking.isLoading} error={tracking.isError ? 'error' : null} onRetry={() => void tracking.refetch()}>
      {data && (
        <div className="space-y-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-3 space-y-0 pb-3">
              <CardTitle className="flex items-center gap-2 text-base"><Send className="h-4 w-4 text-primary" />{tw('trApplications')}<Badge variant="secondary">{data.sent.length}</Badge></CardTitle>
              <Button asChild size="sm" variant="outline"><Link to="/work?path=talent">{tw('browseJobs')}</Link></Button>
            </CardHeader>
            <CardContent>
              <DataState empty={data.sent.length === 0} emptyTitle={tw('trNoApplications')} emptyDescription={tw('trNoApplicationsDesc')} className="py-6">
                <ul className="divide-y divide-border">{data.sent.map((a: any) => {
                  const org = data.parties[a.job_postings?.organization_id];
                  const open = !['withdrawn', 'accepted', 'rejected'].includes(a.status);
                  return (
                    <li key={a.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                      <div className="min-w-0">
                        <p className="font-medium">{a.job_postings?.title ?? '—'}</p>
                        <p className="text-xs text-muted-foreground">{[org?.name, a.job_postings?.location, formatDate(a.created_at)].filter(Boolean).join(' · ')}</p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <WorkStatusBadge status={a.status} />
                        {org && <MessageButton userId={org.id} />}
                        {open && <Button size="sm" variant="outline" onClick={() => void withdraw(a.id)}>{tw('withdraw')}</Button>}
                      </div>
                    </li>
                  );
                })}</ul>
              </DataState>
            </CardContent>
          </Card>
          <WorkContacts title={tw('trInvitations')} icon={Inbox} userId={userId} parties={data.parties} onChanged={refresh}
            rows={data.contacts.filter((c: any) => c.kind === 'invitation' && c.talent_id === userId)} empty={tw('trNoInvitations')} emptyDescription={tw('trNoInvitationsDesc')} />
          <WorkContacts title={tw('trSpontaneous')} icon={UserPlus} userId={userId} parties={data.parties} onChanged={refresh}
            rows={data.contacts.filter((c: any) => c.kind === 'spontaneous' && c.talent_id === userId)} empty={tw('trNoSpontaneous')}
            action={<Button size="sm" variant="outline" onClick={() => setDialogOpen(true)}>{tw('trNewSpontaneous')}</Button>} />
          {dialogOpen && <SpontaneousDialog userId={userId} onClose={() => setDialogOpen(false)} onDone={refresh} />}
        </div>
      )}
    </DataState>
  );
};

const SpontaneousDialog: React.FC<{ userId: string; onClose: () => void; onDone: () => void }> = ({ userId, onClose, onDone }) => {
  const { tw } = useWorkT();
  const { toast } = useToast();
  const [term, setTerm] = useState('');
  const [results, setResults] = useState<PartyProfile[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [chosen, setChosen] = useState<PartyProfile | null>(null);
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    let active = true;
    setResults(null); setFailed(false);
    const timer = window.setTimeout(async () => {
      let query = supabase.from('profiles').select('id, name, avatar_url, user_type').in('user_type', ['organization', 'agent']).neq('id', userId).order('name').limit(8);
      if (term.trim()) query = query.ilike('name', `%${term.trim().replace(/[%_]/g, '')}%`);
      const { data, error } = await query;
      if (!active) return;
      setFailed(!!error); setResults((data ?? []) as PartyProfile[]);
    }, 300);
    return () => { active = false; window.clearTimeout(timer); };
  }, [term, userId]);

  const send = async () => {
    if (!chosen || !window.confirm(tw('trConfirmSend', { name: chosen.name }))) return;
    setSending(true);
    const { error } = await db.from('work_contacts').insert({ kind: 'spontaneous', employer_id: chosen.id, talent_id: userId, message: message.trim() });
    setSending(false);
    if (error) return toast({ title: tw('saveError'), description: error.code === '23505' ? tw('alreadySent') : error.message, variant: 'destructive' });
    toast({ title: tw('trSent') });
    onDone(); onClose();
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader><DialogTitle>{tw('trNewSpontaneous')}</DialogTitle><DialogDescription>{tw('trSpontaneousHint')}</DialogDescription></DialogHeader>
        <div className="space-y-2">
          <Label htmlFor="spont-search">{tw('trSearchEmployer')}</Label>
          <div className="relative"><Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" aria-hidden="true" /><Input id="spont-search" className="pl-9" value={term} onChange={(e) => { setTerm(e.target.value); setChosen(null); }} /></div>
          {results === null ? <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" />{tw('loading')}</p>
            : failed ? <p role="alert" className="text-sm text-destructive">{tw('saveError')}</p>
            : results.length === 0 ? <p className="rounded-md border border-dashed p-3 text-sm text-muted-foreground">{tw('noEmployerFound')}</p>
            : <ul className="space-y-1">{results.map((p) => (
                <li key={p.id} className="flex items-center gap-2">
                  <button type="button" aria-pressed={chosen?.id === p.id} onClick={() => setChosen(p)} className={`flex flex-1 items-center justify-between gap-2 rounded-md border px-3 py-2 text-left text-sm ${chosen?.id === p.id ? 'border-primary bg-primary/5' : 'hover:bg-muted/50'}`}>
                    <span className="font-medium">{p.name}</span><Badge variant="outline">{tw(`ut.${p.user_type}`)}</Badge>
                  </button>
                  <Button asChild size="sm" variant="ghost"><Link to={profilePath(p)} target="_blank">{tw('viewProfile')}</Link></Button>
                </li>
              ))}</ul>}
        </div>
        <div className="space-y-1"><Label htmlFor="spont-message">{tw('yourMessage')}</Label><Textarea id="spont-message" rows={4} maxLength={1000} value={message} onChange={(e) => setMessage(e.target.value)} /></div>
        <DialogFooter><Button variant="outline" onClick={onClose}>{tw('cancel')}</Button><Button disabled={!chosen || !message.trim() || sending} onClick={() => void send()}>{tw('send')}</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default WorkTracking;
