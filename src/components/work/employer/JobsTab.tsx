import React, { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Briefcase, Loader2, MapPin, Pencil, Plus, Trash2, Users } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import DataState from '@/components/DataState';
import { WorkStatusBadge } from '@/components/work/WorkContacts';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useWorkT } from '@/i18n/work';
import { useEmployerJobs } from '@/hooks/useWork';
import { CONTRACT_TYPES, EXPERIENCE_LEVELS, WORK_MODES, splitList } from '@/lib/workMatching';

const db = supabase as any;
const EMPTY = { title: '', description: '', required_skills: '', experience_level: 'any', min_experience_years: '', work_mode: '', country: '', city: '', start_availability: '', job_type: '', salary_range: '', application_deadline: '' };

const JobsTab: React.FC<{ userId: string; onSeeMatches: (jobId: string) => void }> = ({ userId, onSeeMatches }) => {
  const { tw, formatDate } = useWorkT();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const jobs = useEmployerJobs(userId);
  const [editing, setEditing] = useState<any | null>(null);
  const [form, setForm] = useState<any>(EMPTY);
  const [saving, setSaving] = useState(false);
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['work-jobs', userId] });
  const fail = (error: any) => toast({ title: tw('saveError'), description: error?.message, variant: 'destructive' });
  const set = (name: string, value: any) => setForm((s: any) => ({ ...s, [name]: value }));

  const openForm = (job: any | null) => {
    setForm(job ? {
      title: job.title ?? '', description: job.description ?? '', required_skills: (job.required_skills ?? []).join(', '), experience_level: job.experience_level || 'any',
      min_experience_years: job.min_experience_years ?? '', work_mode: job.work_mode ?? '', country: job.country ?? '', city: job.city ?? '', start_availability: job.start_availability ?? '',
      job_type: job.job_type ?? '', salary_range: job.salary_range ?? '', application_deadline: job.application_deadline ? String(job.application_deadline).slice(0, 10) : '',
    } : EMPTY);
    setEditing(job ?? {});
  };

  const save = async (status: 'draft' | 'open') => {
    if (!form.title.trim() || !form.description.trim()) return toast({ title: tw('jobRequired'), variant: 'destructive' });
    if (status === 'open' && editing?.status !== 'open' && !window.confirm(tw('confirmPublish'))) return;
    setSaving(true);
    const payload = {
      title: form.title.trim(), description: form.description.trim(), required_skills: splitList(form.required_skills),
      experience_level: form.experience_level === 'any' ? null : form.experience_level,
      min_experience_years: form.min_experience_years === '' ? null : Number(form.min_experience_years),
      work_mode: form.work_mode || null, country: form.country.trim() || null, city: form.city.trim() || null,
      location: [form.city.trim(), form.country.trim()].filter(Boolean).join(', ') || null,
      start_availability: form.start_availability.trim() || null, job_type: form.job_type || null, salary_range: form.salary_range.trim() || null,
      application_deadline: form.application_deadline || null, status,
    };
    const { error } = editing?.id ? await db.from('job_postings').update(payload).eq('id', editing.id) : await db.from('job_postings').insert({ ...payload, organization_id: userId });
    setSaving(false);
    if (error) return fail(error);
    setEditing(null);
    toast({ title: status === 'open' ? tw('jobPublished') : tw('jobDraftSaved') });
    await refresh();
  };

  const setStatus = async (job: any, status: string) => {
    if (status === 'open' && !window.confirm(tw('confirmPublish'))) return;
    const { error } = await db.from('job_postings').update({ status }).eq('id', job.id);
    if (error) return fail(error);
    await refresh();
  };

  const remove = async (job: any) => {
    if (!window.confirm(tw('confirmDelete', { title: job.title }))) return;
    const { error } = await db.from('job_postings').delete().eq('id', job.id);
    if (error) return fail(error);
    await refresh();
  };

  const rows = jobs.data ?? [];
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-2xl text-sm text-muted-foreground">{tw('fairNote')}</p>
        <Button onClick={() => openForm(null)} className="gap-1"><Plus className="h-4 w-4" />{tw('newJob')}</Button>
      </div>
      <DataState loading={jobs.isLoading} error={jobs.isError ? 'error' : null} onRetry={() => void jobs.refetch()} empty={!jobs.isLoading && !jobs.isError && rows.length === 0} emptyTitle={tw('noJobs')} emptyDescription={tw('noJobsDesc')}
        action={<Button variant="outline" onClick={() => openForm(null)}>{tw('newJob')}</Button>}>
        <ul className="space-y-3">{rows.map((job) => (
          <li key={job.id}><Card><CardContent className="space-y-3 p-4" data-testid={`job-${job.id}`}>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <h3 className="flex items-center gap-2 font-semibold"><Briefcase className="h-4 w-4 text-primary" aria-hidden="true" />{job.title}</h3>
                <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                  {(job.location || job.work_mode) && <span className="flex items-center gap-1"><MapPin className="h-3 w-3" />{[job.location, job.work_mode ? tw(`wm.${job.work_mode}`) : ''].filter(Boolean).join(' · ')}</span>}
                  {job.job_type && <span>{CONTRACT_TYPES.includes(job.job_type) ? tw(`ct.${job.job_type}`) : job.job_type}</span>}
                  {job.salary_range && <span>{job.salary_range}</span>}
                  <span>{formatDate(job.created_at)}</span>
                </p>
              </div>
              <WorkStatusBadge status={job.status} />
            </div>
            {(job.required_skills?.length ?? 0) > 0 && <div className="flex flex-wrap gap-1">{job.required_skills.map((s: string) => <Badge key={s} variant="secondary" className="font-normal">{s}</Badge>)}</div>}
            <div className="flex flex-wrap gap-2">
              <Button size="sm" onClick={() => onSeeMatches(job.id)} className="gap-1"><Users className="h-4 w-4" />{tw('seeMatches')}</Button>
              <Button size="sm" variant="outline" onClick={() => openForm(job)} className="gap-1"><Pencil className="h-4 w-4" />{tw('edit')}</Button>
              {job.status === 'open' ? <Button size="sm" variant="outline" onClick={() => void setStatus(job, 'closed')}>{tw('closeJob')}</Button>
                : <Button size="sm" variant="outline" onClick={() => void setStatus(job, 'open')}>{tw('publish')}</Button>}
              <Button size="sm" variant="ghost" className="gap-1 text-destructive" onClick={() => void remove(job)}><Trash2 className="h-4 w-4" />{tw('delete')}</Button>
            </div>
          </CardContent></Card></li>
        ))}</ul>
      </DataState>

      <Dialog open={!!editing} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader><DialogTitle>{editing?.id ? tw('editJob') : tw('newJob')}</DialogTitle><DialogDescription>{tw('fairNote')}</DialogDescription></DialogHeader>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1 sm:col-span-2"><Label htmlFor="job-title">{tw('jTitle')} *</Label><Input id="job-title" maxLength={160} value={form.title} onChange={(e) => set('title', e.target.value)} /></div>
            <div className="space-y-1 sm:col-span-2"><Label htmlFor="job-description">{tw('fDescription')} *</Label><Textarea id="job-description" rows={4} maxLength={4000} value={form.description} onChange={(e) => set('description', e.target.value)} /></div>
            <div className="space-y-1 sm:col-span-2"><Label htmlFor="job-skills">{tw('jSkills')}</Label><Input id="job-skills" value={form.required_skills} onChange={(e) => set('required_skills', e.target.value)} placeholder={tw('listHint')} /></div>
            <div className="space-y-1"><Label htmlFor="job-level">{tw('jExpLevel')}</Label>
              <Select value={form.experience_level} onValueChange={(v) => set('experience_level', v)}><SelectTrigger id="job-level"><SelectValue /></SelectTrigger>
                <SelectContent>{EXPERIENCE_LEVELS.map((l) => <SelectItem key={l} value={l}>{tw(`xl.${l}`)}</SelectItem>)}</SelectContent></Select></div>
            <div className="space-y-1"><Label htmlFor="job-years">{tw('jMinYears')}</Label><Input id="job-years" type="number" min={0} max={60} value={form.min_experience_years} onChange={(e) => set('min_experience_years', e.target.value)} /></div>
            <div className="space-y-1"><Label htmlFor="job-mode">{tw('jWorkMode')}</Label>
              <Select value={form.work_mode || 'none'} onValueChange={(v) => set('work_mode', v === 'none' ? '' : v)}><SelectTrigger id="job-mode"><SelectValue /></SelectTrigger>
                <SelectContent><SelectItem value="none">{tw('notSpecified')}</SelectItem>{WORK_MODES.map((m) => <SelectItem key={m} value={m}>{tw(`wm.${m}`)}</SelectItem>)}</SelectContent></Select></div>
            <div className="space-y-1"><Label htmlFor="job-contract">{tw('jContract')}</Label>
              <Select value={form.job_type || 'none'} onValueChange={(v) => set('job_type', v === 'none' ? '' : v)}><SelectTrigger id="job-contract"><SelectValue /></SelectTrigger>
                <SelectContent><SelectItem value="none">{tw('notSpecified')}</SelectItem>{CONTRACT_TYPES.map((c) => <SelectItem key={c} value={c}>{tw(`ct.${c}`)}</SelectItem>)}
                  {form.job_type && !(CONTRACT_TYPES as readonly string[]).includes(form.job_type) && <SelectItem value={form.job_type}>{form.job_type}</SelectItem>}</SelectContent></Select></div>
            <div className="space-y-1"><Label htmlFor="job-country">{tw('fCountry')}</Label><Input id="job-country" maxLength={80} value={form.country} onChange={(e) => set('country', e.target.value)} /></div>
            <div className="space-y-1"><Label htmlFor="job-city">{tw('fCity')}</Label><Input id="job-city" maxLength={80} value={form.city} onChange={(e) => set('city', e.target.value)} /></div>
            <div className="space-y-1"><Label htmlFor="job-start">{tw('jAvailability')}</Label><Input id="job-start" maxLength={120} value={form.start_availability} onChange={(e) => set('start_availability', e.target.value)} /></div>
            <div className="space-y-1"><Label htmlFor="job-salary">{tw('jSalary')}</Label><Input id="job-salary" maxLength={120} value={form.salary_range} onChange={(e) => set('salary_range', e.target.value)} /></div>
            <div className="space-y-1"><Label htmlFor="job-deadline">{tw('jDeadline')}</Label><Input id="job-deadline" type="date" value={form.application_deadline} onChange={(e) => set('application_deadline', e.target.value)} /></div>
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setEditing(null)}>{tw('cancel')}</Button>
            <Button variant="outline" disabled={saving} onClick={() => void save('draft')}>{tw('saveDraft')}</Button>
            <Button disabled={saving} onClick={() => void save('open')}>{saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}{tw('publish')}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default JobsTab;
