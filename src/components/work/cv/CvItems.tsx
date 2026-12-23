import React, { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Award, Briefcase, GraduationCap, Loader2, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import DataState from '@/components/DataState';
import DeclarationBadge from '@/components/work/DeclarationBadge';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useWorkT } from '@/i18n/work';
import { declarationState, type CvTarget } from '@/lib/workMatching';
import { searchVerifiedOrganizations, type PartyProfile } from '@/hooks/useWork';

const db = supabase as any;

interface Field { name: string; label: string; kind: 'text' | 'date' | 'year' | 'textarea' | 'check' | 'select' | 'url'; required?: boolean; options?: string[]; optionPrefix?: string; full?: boolean }
interface Config {
  table: string; icon: React.ElementType; heading: string; empty: string; fields: Field[];
  title: (r: any) => string; subtitle: (r: any) => string; orgName: (r: any) => string;
}

export const CV_CONFIG: Record<CvTarget, Config> = {
  experience: {
    table: 'talent_experiences', icon: Briefcase, heading: 'experiences', empty: 'noExperiences',
    fields: [
      { name: 'title', label: 'fTitle', kind: 'text', required: true }, { name: 'organization', label: 'fOrganization', kind: 'text' },
      { name: 'country', label: 'fCountry', kind: 'text' }, { name: 'city', label: 'fCity', kind: 'text' },
      { name: 'start_date', label: 'fStart', kind: 'date' }, { name: 'end_date', label: 'fEnd', kind: 'date' },
      { name: 'is_current', label: 'fCurrent', kind: 'check', full: true }, { name: 'description', label: 'fDescription', kind: 'textarea', full: true },
    ],
    title: (r) => r.title, subtitle: (r) => [r.organization, r.city, r.country].filter(Boolean).join(' · '), orgName: (r) => r.organization || '',
  },
  education: {
    table: 'talent_education', icon: GraduationCap, heading: 'education', empty: 'noEducation',
    fields: [
      { name: 'institution', label: 'fInstitution', kind: 'text', required: true },
      { name: 'education_type', label: 'fEduType', kind: 'select', options: ['school', 'university', 'training', 'certification', 'diploma', 'other'], optionPrefix: 'edu.' },
      { name: 'degree', label: 'fDegree', kind: 'text' }, { name: 'field_of_study', label: 'fField', kind: 'text' },
      { name: 'start_year', label: 'fStartYear', kind: 'year' }, { name: 'end_year', label: 'fEndYear', kind: 'year' },
      { name: 'is_current', label: 'fCurrent', kind: 'check', full: true }, { name: 'description', label: 'fDescription', kind: 'textarea', full: true },
    ],
    title: (r) => [r.degree, r.field_of_study].filter(Boolean).join(' · ') || r.institution, subtitle: (r) => r.institution, orgName: (r) => r.institution || '',
  },
  achievement: {
    table: 'talent_achievements', icon: Award, heading: 'achievements', empty: 'noAchievements',
    fields: [
      { name: 'title', label: 'fAchTitle', kind: 'text', required: true, full: true },
      { name: 'achievement_type', label: 'fAchType', kind: 'select', options: ['certification', 'award', 'competition', 'publication', 'performance', 'record'], optionPrefix: 'ach.' },
      { name: 'date', label: 'fDate', kind: 'date' },
      { name: 'external_link', label: 'fLink', kind: 'url', full: true }, { name: 'description', label: 'fDescription', kind: 'textarea', full: true },
    ],
    title: (r) => r.title, subtitle: (r) => r.category || '', orgName: () => '',
  },
};

/** Empty form for a CV item, or the form filled from an existing row. Shared with the administration editor. */
export const cvFormFromRow = (type: CvTarget, row?: any | null): Record<string, any> =>
  Object.fromEntries(CV_CONFIG[type].fields.map((f) => [f.name, row?.[f.name] ?? (f.kind === 'check' ? false : '')]));

/** Turns the form into the row to store, with the same normalisation for members and administration. */
export const buildCvPayload = (type: CvTarget, form: Record<string, any>): Record<string, any> => {
  const payload: Record<string, any> = {};
  CV_CONFIG[type].fields.forEach((f) => {
    const value = form[f.name];
    if (f.kind === 'check') payload[f.name] = !!value;
    else if (f.kind === 'year') payload[f.name] = value === '' || value == null ? null : Number(value);
    else payload[f.name] = typeof value === 'string' && value.trim() === '' ? null : typeof value === 'string' ? value.trim() : value;
  });
  if (payload.is_current) { if ('end_date' in payload) payload.end_date = null; if ('end_year' in payload) payload.end_year = null; }
  if (type === 'education' && !payload.education_type) payload.education_type = 'other';
  return payload;
};

/** The fields of a CV item form, used by the member's CV editor and by the administration. */
export const CvFormFields: React.FC<{ type: CvTarget; form: Record<string, any>; onChange: (name: string, value: any) => void }> = ({ type, form, onChange }) => {
  const config = CV_CONFIG[type];
  const { tw } = useWorkT();
  return <>{config.fields.map((f) => {
              const id = `cv-${type}-${f.name}`;
              const wide = f.full ? 'sm:col-span-2' : '';
              if (f.kind === 'check') return (
                <div key={f.name} className={`flex items-center gap-2 ${wide}`}>
                  <Checkbox id={id} checked={!!form[f.name]} onCheckedChange={(checked) => onChange(f.name, checked === true)} />
                  <Label htmlFor={id}>{tw(f.label)}</Label>
                </div>
              );
              return (
                <div key={f.name} className={`space-y-1 ${wide}`}>
                  <Label htmlFor={id}>{tw(f.label)}{f.required ? ' *' : ''}</Label>
                  {f.kind === 'textarea' ? <Textarea id={id} rows={3} maxLength={1500} value={form[f.name] ?? ''} onChange={(e) => onChange(f.name, e.target.value)} />
                    : f.kind === 'select' ? (
                      <Select value={form[f.name] || undefined} onValueChange={(value) => onChange(f.name, value)}>
                        <SelectTrigger id={id}><SelectValue placeholder="—" /></SelectTrigger>
                        <SelectContent>{f.options!.map((o) => <SelectItem key={o} value={o}>{tw(`${f.optionPrefix}${o}`)}</SelectItem>)}</SelectContent>
                      </Select>
                    ) : <Input id={id} required={f.required} maxLength={200} type={f.kind === 'date' ? 'date' : f.kind === 'year' ? 'number' : f.kind === 'url' ? 'url' : 'text'}
                        min={f.kind === 'year' ? 1940 : undefined} max={f.kind === 'year' ? 2100 : undefined}
                        disabled={(f.name === 'end_date' || f.name === 'end_year') && !!form.is_current}
                        value={form[f.name] ?? ''} onChange={(e) => onChange(f.name, e.target.value)} />}
                </div>
              );
            })}</>;
};

const SOURCE_KEY: Record<string, string> = { manual: 'srcManual', yat_learning: 'srcLearning', yat_work: 'srcWork', yat_events: 'srcEvents' };

interface SectionProps { type: CvTarget; userId: string; rows: any[]; verifications: any[] }

const CvItems: React.FC<SectionProps> = ({ type, userId, rows, verifications }) => {
  const config = CV_CONFIG[type];
  const { tw, formatDate } = useWorkT();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState<any | null>(null);
  const [form, setForm] = useState<Record<string, any>>({});
  const [saving, setSaving] = useState(false);
  const [verifying, setVerifying] = useState<any | null>(null);
  const [contesting, setContesting] = useState<any | null>(null);
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['work-cv', userId] });
  const fail = (error: any) => toast({ title: tw('saveError'), description: error?.message, variant: 'destructive' });

  const openForm = (row: any | null) => {
    setForm(cvFormFromRow(type, row));
    setEditing(row ?? {});
  };

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    try {
      const payload = buildCvPayload(type, form);
      const { error } = editing?.id
        ? await db.from(config.table).update(payload).eq('id', editing.id)
        : await db.from(config.table).insert({ ...payload, user_id: userId });
      if (error) throw error;
      setEditing(null);
      toast({ title: tw('saved') });
      await refresh();
    } catch (error) { fail(error); } finally { setSaving(false); }
  };

  const remove = async (row: any) => {
    if (!window.confirm(tw('confirmDelete', { title: config.title(row) }))) return;
    const { error } = await db.from(config.table).delete().eq('id', row.id);
    if (error) return fail(error);
    await refresh();
  };

  const setVisibility = async (row: any, visibility: string) => {
    const { error } = await db.from(config.table).update({ visibility }).eq('id', row.id);
    if (error) return fail(error);
    toast({ title: tw('saved') });
    await refresh();
  };

  const period = (row: any) => type === 'experience'
    ? [formatDate(row.start_date), row.is_current ? tw('fCurrent') : formatDate(row.end_date)].filter(Boolean).join(' – ')
    : type === 'education'
      ? [row.start_year, row.is_current ? tw('fCurrent') : row.end_year].filter(Boolean).join(' – ')
      : formatDate(row.date);

  const Icon = config.icon;
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-3 space-y-0 pb-3">
        <CardTitle className="flex items-center gap-2 text-base"><Icon className="h-4 w-4 text-primary" aria-hidden="true" />{tw(config.heading)}<Badge variant="secondary">{rows.length}</Badge></CardTitle>
        <Button size="sm" variant="outline" onClick={() => openForm(null)} className="gap-1"><Plus className="h-4 w-4" />{tw('add')}</Button>
      </CardHeader>
      <CardContent>
        <DataState empty={rows.length === 0} emptyTitle={tw(config.empty)} className="py-6">
          <ul className="divide-y divide-border">
            {rows.map((row) => {
              const verification = verifications.find((v) => v.item_type === type && v.item_id === row.id) ?? null;
              const state = declarationState(verification);
              return (
                <li key={row.id} className="space-y-2 py-4" data-testid={`cv-${type}-${row.id}`}>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-medium text-foreground">{config.title(row)}</p>
                      {config.subtitle(row) && <p className="text-sm text-muted-foreground">{config.subtitle(row)}</p>}
                      {period(row) && <p className="text-xs text-muted-foreground">{period(row)}</p>}
                    </div>
                    <div className="flex items-center gap-1">
                      <Select value={row.visibility || 'public'} onValueChange={(value) => void setVisibility(row, value)}>
                        <SelectTrigger className="h-8 w-[170px] text-xs" aria-label={tw('visibility')}><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="public">{tw('visPublic')}</SelectItem>
                          <SelectItem value="employers">{tw('visEmployers')}</SelectItem>
                          <SelectItem value="private">{tw('visPrivate')}</SelectItem>
                        </SelectContent>
                      </Select>
                      <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => openForm(row)} aria-label={tw('edit')}><Pencil className="h-4 w-4" /></Button>
                      <Button size="icon" variant="ghost" className="h-8 w-8 text-destructive" onClick={() => void remove(row)} aria-label={tw('delete')}><Trash2 className="h-4 w-4" /></Button>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="secondary" className="font-normal">{tw('source')} : {tw(SOURCE_KEY[row.source] ?? 'srcManual')}</Badge>
                    <DeclarationBadge verification={verification} details />
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {state === 'declared' && <Button size="sm" variant="outline" onClick={() => setVerifying(row)}>{tw('askVerif')}</Button>}
                    {(state === 'pending' || state === 'rejected') && <Button size="sm" variant="ghost" onClick={() => setVerifying(row)}>{tw('askAgain')}</Button>}
                    {state === 'rejected' && <Button size="sm" variant="outline" onClick={() => setContesting(verification)}>{tw('contest')}</Button>}
                  </div>
                </li>
              );
            })}
          </ul>
        </DataState>
      </CardContent>

      <Dialog open={!!editing} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>{editing?.id ? tw('edit') : tw('add')} · {tw(config.heading)}</DialogTitle>
            <DialogDescription>{editing?.id ? tw('correctionNote') : tw('declareNote')}</DialogDescription>
          </DialogHeader>
          <form onSubmit={save} className="grid gap-3 sm:grid-cols-2">
            <CvFormFields type={type} form={form} onChange={(name, value) => setForm((st) => ({ ...st, [name]: value }))} />
            <DialogFooter className="sm:col-span-2">
              <Button type="button" variant="outline" onClick={() => setEditing(null)}>{tw('cancel')}</Button>
              <Button type="submit" disabled={saving}>{saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}{tw('save')}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {verifying && <VerifyDialog type={type} item={verifying} label={config.title(verifying)} defaultOrg={config.orgName(verifying)} onClose={() => setVerifying(null)} onDone={refresh} />}
      {contesting && <ContestDialog verification={contesting} onClose={() => setContesting(null)} onDone={refresh} />}
    </Card>
  );
};

const VerifyDialog: React.FC<{ type: CvTarget; item: any; label: string; defaultOrg: string; onClose: () => void; onDone: () => void }> = ({ type, item, label, defaultOrg, onClose, onDone }) => {
  const { tw } = useWorkT();
  const { toast } = useToast();
  const [term, setTerm] = useState(defaultOrg);
  const [results, setResults] = useState<PartyProfile[] | null>(null);
  const [searchError, setSearchError] = useState(false);
  const [chosen, setChosen] = useState<PartyProfile | null>(null);
  const [unknownName, setUnknownName] = useState(defaultOrg);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    let active = true;
    setResults(null); setSearchError(false);
    const timer = window.setTimeout(() => {
      searchVerifiedOrganizations(term).then((rows) => { if (active) setResults(rows); }).catch(() => { if (active) { setResults([]); setSearchError(true); } });
    }, 300);
    return () => { active = false; window.clearTimeout(timer); };
  }, [term]);

  const send = async (orgId: string | null, name: string) => {
    setSending(true);
    const { error } = await db.rpc('request_cv_verification', { _item_type: type, _item_id: item.id, _org_user_id: orgId, _org_name: name });
    setSending(false);
    if (error) return toast({ title: tw('saveError'), description: error.message, variant: 'destructive' });
    toast({ title: tw('requestSent'), description: orgId ? tw('requestSentOrg', { org: name }) : tw('requestSentTeam') });
    onDone(); onClose();
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader><DialogTitle>{tw('verifDialogTitle')}</DialogTitle><DialogDescription>{tw('verifDialogDesc', { title: label })}</DialogDescription></DialogHeader>
        <div className="space-y-2">
          <Label htmlFor="verify-org-search">{tw('searchOrg')}</Label>
          <div className="relative"><Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" aria-hidden="true" /><Input id="verify-org-search" className="pl-9" value={term} onChange={(e) => { setTerm(e.target.value); setChosen(null); }} /></div>
          {results === null ? <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" />{tw('loading')}</p>
            : searchError ? <p role="alert" className="text-sm text-destructive">{tw('saveError')}</p>
            : results.length === 0 ? <p className="rounded-md border border-dashed p-3 text-sm text-muted-foreground">{tw('noVerifiedOrg')}</p>
            : <ul className="space-y-1">{results.map((org) => (
                <li key={org.id}><button type="button" aria-pressed={chosen?.id === org.id} onClick={() => setChosen(org)} className={`flex w-full items-center justify-between gap-2 rounded-md border px-3 py-2 text-left text-sm ${chosen?.id === org.id ? 'border-primary bg-primary/5' : 'hover:bg-muted/50'}`}>
                  <span className="font-medium">{org.name}</span><Badge variant="outline" className="border-primary/40 text-primary">{tw('verifiedOrg')}</Badge>
                </button></li>
              ))}</ul>}
          <Button className="w-full" disabled={!chosen || sending} onClick={() => chosen && void send(chosen.id, chosen.name)}>{tw('sendRequestTo', { org: chosen?.name ?? '…' })}</Button>
        </div>
        <div className="space-y-2 border-t pt-4">
          <p className="text-sm font-medium">{tw('unknownOrg')}</p>
          <p className="text-sm text-muted-foreground">{tw('unknownOrgDesc')}</p>
          <Label htmlFor="verify-org-name">{tw('orgName')}</Label>
          <Input id="verify-org-name" maxLength={160} value={unknownName} onChange={(e) => setUnknownName(e.target.value)} />
          <Button variant="outline" className="w-full" disabled={!unknownName.trim() || sending} onClick={() => void send(null, unknownName.trim())}>{tw('sendToTeam')}</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

const ContestDialog: React.FC<{ verification: any; onClose: () => void; onDone: () => void }> = ({ verification, onClose, onDone }) => {
  const { tw } = useWorkT();
  const { toast } = useToast();
  const [note, setNote] = useState('');
  const [sending, setSending] = useState(false);
  const send = async () => {
    setSending(true);
    const { error } = await db.rpc('contest_cv_verification', { _id: verification.id, _note: note });
    setSending(false);
    if (error) return toast({ title: tw('saveError'), description: error.message, variant: 'destructive' });
    toast({ title: tw('contestSent') });
    onDone(); onClose();
  };
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader><DialogTitle>{tw('contestTitle')}</DialogTitle><DialogDescription>{tw('contestHint')}</DialogDescription></DialogHeader>
        {verification.reason && <p className="rounded-md bg-muted p-3 text-sm">{tw('vReason', { reason: verification.reason })}</p>}
        <div className="space-y-1"><Label htmlFor="contest-note">{tw('contestNoteLabel')}</Label><Textarea id="contest-note" rows={4} maxLength={1000} value={note} onChange={(e) => setNote(e.target.value)} /></div>
        <DialogFooter><Button variant="outline" onClick={onClose}>{tw('cancel')}</Button><Button disabled={!note.trim() || sending} onClick={() => void send()}>{tw('contestSend')}</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default CvItems;
