import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, HelpCircle, MapPin, Send, ShieldCheck, X } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import DataState from '@/components/DataState';
import { MessageButton } from '@/components/work/WorkContacts';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useWorkT } from '@/i18n/work';
import { useEmployerJobs } from '@/hooks/useWork';
import { CONTRACT_TYPES, WORK_MODES, matchTalent, type Criterion } from '@/lib/workMatching';

const db = supabase as any;
const PAGE = 12;
const ICON = { match: Check, gap: X, unknown: HelpCircle };
const TONE = { match: 'text-primary', gap: 'text-destructive', unknown: 'text-muted-foreground' };

/** Talents who chose to be visible to employers, ranked for one offer. Nobody is filtered out by the ranking. */
const TalentPool: React.FC<{ userId: string }> = ({ userId }) => {
  const { tw, formatDate } = useWorkT();
  const [params, setParams] = useSearchParams();
  const jobs = useEmployerJobs(userId);
  const jobId = params.get('job') || '';
  const q = params.get('q') || '';
  const country = params.get('country') || '';
  const mode = params.get('mode') || '';
  const contract = params.get('contract') || '';
  const avail = params.get('avail') || '';
  const page = Math.max(1, Number(params.get('page')) || 1);
  const [qInput, setQInput] = useState(q);
  const [countryInput, setCountryInput] = useState(country);
  const [inviting, setInviting] = useState<any | null>(null);
  const job = (jobs.data ?? []).find((j) => j.id === jobId) ?? null;
  const skills: string[] = job?.required_skills ?? [];

  const update = (changes: Record<string, string>) => setParams((prev) => {
    const next = new URLSearchParams(prev);
    Object.entries({ page: '', ...changes }).forEach(([k, v]) => { if (v) next.set(k, v); else next.delete(k); });
    return next;
  }, { replace: true });

  useEffect(() => {
    const timer = window.setTimeout(() => { if (qInput !== q || countryInput !== country) update({ q: qInput, country: countryInput }); }, 400);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [qInput, countryInput]);

  const pool = useQuery({
    queryKey: ['work-talent-pool', userId, jobId, skills.join('|'), q, country, mode, contract, avail, page],
    enabled: !jobId || !!job || !jobs.isLoading,
    queryFn: async () => {
      const { data, error } = await db.rpc('employer_talent_search', {
        _skills: skills, _q: q || null, _country: country || null, _work_mode: mode || null, _contract_type: contract || null,
        _availability: avail || null, _limit: PAGE, _offset: (page - 1) * PAGE,
      });
      if (error) throw error;
      return (data ?? []) as any[];
    },
  });
  const rows = pool.data ?? [];
  const total = Number(rows[0]?.total_count ?? 0);
  const pages = Math.max(1, Math.ceil(total / PAGE));

  const line = (c: Criterion) => {
    const Icon = ICON[c.state];
    const text = tw(`m.${c.key}.${c.state}`, { n: String(c.key === 'skills' ? c.matched?.length ?? 0 : c.value ?? ''), total: String(skills.length), min: String(c.asked ?? ''), list: (c.matched ?? []).join(', ') });
    return (
      <li key={c.key} className="flex items-start gap-2 text-sm"><Icon className={`mt-0.5 h-4 w-4 shrink-0 ${TONE[c.state]}`} aria-hidden="true" />
        <span>{text}{c.key === 'skills' && c.state !== 'unknown' && (c.missing?.length ?? 0) > 0 && <span className="text-muted-foreground"> — {tw('missingSkills', { list: c.missing!.join(', ') })}</span>}</span></li>
    );
  };

  return (
    <div className="space-y-4">
      <Card><CardContent className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="space-y-1 sm:col-span-2 lg:col-span-3"><Label htmlFor="pool-job">{tw('matchChooseJob')}</Label>
          <Select value={jobId || 'none'} onValueChange={(v) => update({ job: v === 'none' ? '' : v })}><SelectTrigger id="pool-job"><SelectValue /></SelectTrigger>
            <SelectContent><SelectItem value="none">{tw('noJobFilter')}</SelectItem>{(jobs.data ?? []).map((j) => <SelectItem key={j.id} value={j.id}>{j.title}</SelectItem>)}</SelectContent></Select></div>
        <div className="space-y-1"><Label htmlFor="pool-q">{tw('fQuery')}</Label><Input id="pool-q" value={qInput} onChange={(e) => setQInput(e.target.value)} /></div>
        <div className="space-y-1"><Label htmlFor="pool-country">{tw('fCountry')}</Label><Input id="pool-country" value={countryInput} onChange={(e) => setCountryInput(e.target.value)} /></div>
        <div className="space-y-1"><Label htmlFor="pool-avail">{tw('availability')}</Label>
          <Select value={avail || 'any'} onValueChange={(v) => update({ avail: v === 'any' ? '' : v })}><SelectTrigger id="pool-avail"><SelectValue /></SelectTrigger>
            <SelectContent><SelectItem value="any">{tw('any')}</SelectItem><SelectItem value="available">{tw('av.available')}</SelectItem><SelectItem value="open">{tw('av.open')}</SelectItem></SelectContent></Select></div>
        <div className="space-y-1"><Label htmlFor="pool-mode">{tw('jWorkMode')}</Label>
          <Select value={mode || 'any'} onValueChange={(v) => update({ mode: v === 'any' ? '' : v })}><SelectTrigger id="pool-mode"><SelectValue /></SelectTrigger>
            <SelectContent><SelectItem value="any">{tw('any')}</SelectItem>{WORK_MODES.map((m) => <SelectItem key={m} value={m}>{tw(`wm.${m}`)}</SelectItem>)}</SelectContent></Select></div>
        <div className="space-y-1"><Label htmlFor="pool-contract">{tw('jContract')}</Label>
          <Select value={contract || 'any'} onValueChange={(v) => update({ contract: v === 'any' ? '' : v })}><SelectTrigger id="pool-contract"><SelectValue /></SelectTrigger>
            <SelectContent><SelectItem value="any">{tw('any')}</SelectItem>{CONTRACT_TYPES.map((c) => <SelectItem key={c} value={c}>{tw(`ct.${c}`)}</SelectItem>)}</SelectContent></Select></div>
        <p className="text-xs text-muted-foreground sm:col-span-2 lg:col-span-3">{job ? tw('matchNote') : tw('searchNote')} {tw('fairNote')}</p>
      </CardContent></Card>

      <DataState loading={pool.isLoading} error={pool.isError ? 'error' : null} errorDescription={(pool.error as any)?.message} onRetry={() => void pool.refetch()}
        empty={!pool.isLoading && !pool.isError && rows.length === 0} emptyTitle={tw('noTalents')} emptyDescription={tw('noTalentsDesc')}>
        <p className="text-sm text-muted-foreground" data-testid="pool-count">{tw('results', { n: String(total) })}</p>
        <ul className="grid gap-3 md:grid-cols-2">{rows.map((t) => {
          const match = job ? matchTalent(job, t) : null;
          return (
            <li key={t.id}><Card className="h-full"><CardContent className="space-y-3 p-4">
              <div className="flex items-start gap-3">
                <Avatar className="h-12 w-12"><AvatarImage src={t.avatar_url || ''} alt="" /><AvatarFallback>{(t.name || '?').slice(0, 2)}</AvatarFallback></Avatar>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{t.name}</p>
                  {t.professional_title && <p className="text-sm text-muted-foreground">{t.professional_title}</p>}
                  {(t.city || t.country) && <p className="flex items-center gap-1 text-xs text-muted-foreground"><MapPin className="h-3 w-3" />{[t.city, t.country].filter(Boolean).join(', ')}</p>}
                </div>
                {t.verified_count > 0 && <Badge variant="outline" className="gap-1 border-primary/40 text-primary"><ShieldCheck className="h-3 w-3" />{tw('verifiedItems', { n: String(t.verified_count) })}</Badge>}
              </div>
              {t.skills.length > 0 && <div className="flex flex-wrap gap-1">{t.skills.slice(0, 8).map((s: string) => <Badge key={s} variant="secondary" className="font-normal">{s}</Badge>)}</div>}
              <p className="text-xs text-muted-foreground">{[t.desired_roles.join(', '), t.languages.join(', '), t.available_from ? tw('fromDate', { date: formatDate(t.available_from) }) : ''].filter(Boolean).join(' · ')}</p>
              {match && <div className="rounded-md border bg-muted/40 p-3"><p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{tw('whyTitle')}</p><ul className="space-y-1">{match.criteria.map(line)}</ul></div>}
              <div className="flex flex-wrap gap-2">
                <Button size="sm" onClick={() => setInviting(t)} className="gap-1"><Send className="h-4 w-4" />{tw('invite')}</Button>
                <Button asChild size="sm" variant="outline"><Link to={`/talent/${t.id}`}>{tw('viewProfile')}</Link></Button>
                <MessageButton userId={t.id} />
              </div>
            </CardContent></Card></li>
          );
        })}</ul>
        {pages > 1 && <div className="flex items-center justify-center gap-3">
          <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => update({ page: String(page - 1) })}>{tw('prev')}</Button>
          <span className="text-sm text-muted-foreground">{page} / {pages}</span>
          <Button size="sm" variant="outline" disabled={page >= pages} onClick={() => update({ page: String(page + 1) })}>{tw('next')}</Button>
        </div>}
      </DataState>
      {inviting && <InviteDialog userId={userId} talent={inviting} jobId={job?.id ?? null} jobTitle={job?.title ?? null} onClose={() => setInviting(null)} />}
    </div>
  );
};

const InviteDialog: React.FC<{ userId: string; talent: any; jobId: string | null; jobTitle: string | null; onClose: () => void }> = ({ userId, talent, jobId, jobTitle, onClose }) => {
  const { tw } = useWorkT();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const send = async () => {
    setSending(true);
    const { error } = await db.from('work_contacts').insert({ kind: 'invitation', employer_id: userId, talent_id: talent.id, job_id: jobId, message: message.trim() });
    setSending(false);
    if (error) return toast({ title: tw('saveError'), description: error.code === '23505' ? tw('alreadySent') : error.message, variant: 'destructive' });
    toast({ title: tw('inviteSent') });
    await queryClient.invalidateQueries({ queryKey: ['work-tracking', userId] });
    onClose();
  };
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader><DialogTitle>{tw('inviteTitle', { name: talent.name })}</DialogTitle><DialogDescription>{tw('inviteHint')}</DialogDescription></DialogHeader>
        {jobTitle && <p className="text-sm">{tw('forJob', { job: jobTitle })}</p>}
        <div className="space-y-1"><Label htmlFor="invite-message">{tw('yourMessage')}</Label><Textarea id="invite-message" rows={4} maxLength={1000} value={message} onChange={(e) => setMessage(e.target.value)} /></div>
        <DialogFooter><Button variant="outline" onClick={onClose}>{tw('cancel')}</Button><Button disabled={!message.trim() || sending} onClick={() => void send()}>{tw('sendInvitation')}</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default TalentPool;
