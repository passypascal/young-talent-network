import React, { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Eye, EyeOff, Loader2, SlidersHorizontal } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useWorkT } from '@/i18n/work';
import { CONTRACT_TYPES, WORK_MODES, splitList } from '@/lib/workMatching';

const db = supabase as any;

export const ToggleChips: React.FC<{ options: readonly string[]; value: string[]; onChange: (next: string[]) => void; label: (option: string) => string; legend: string }> = ({ options, value, onChange, label, legend }) => (
  <fieldset className="space-y-2">
    <legend className="text-sm font-medium">{legend}</legend>
    <div className="flex flex-wrap gap-2">
      {options.map((option) => {
        const active = value.includes(option);
        return (
          <button key={option} type="button" aria-pressed={active} onClick={() => onChange(active ? value.filter((v) => v !== option) : [...value, option])}
            className={`rounded-full border px-3 py-1 text-sm transition-colors ${active ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-background hover:bg-muted'}`}>
            {label(option)}
          </button>
        );
      })}
    </div>
  </fieldset>
);

const CvPreferences: React.FC<{ userId: string; prefs: any; availability: string | null }> = ({ userId, prefs, availability }) => {
  const { tw, formatDate } = useWorkT();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [form, setForm] = useState<any>({});
  const [saving, setSaving] = useState(false);
  const [toggling, setToggling] = useState(false);

  useEffect(() => {
    setForm({
      desired_roles: (prefs?.desired_roles ?? []).join(', '), preferred_locations: (prefs?.preferred_locations ?? []).join(', '),
      contract_types: prefs?.contract_types ?? [], work_modes: prefs?.work_modes ?? [], open_to_relocation: prefs?.open_to_relocation ?? false,
      available_from: prefs?.available_from ?? '', experience_years: prefs?.experience_years ?? '', salary_expectation: prefs?.salary_expectation ?? '',
      share_skills: prefs?.share_skills ?? true, share_languages: prefs?.share_languages ?? true, share_availability: prefs?.share_availability ?? true,
      availability: availability ?? '',
    });
  }, [prefs, availability]);

  const refresh = () => queryClient.invalidateQueries({ queryKey: ['work-cv', userId] });
  const visible = !!prefs?.visible_to_employers;

  const toggleVisible = async (next: boolean) => {
    setToggling(true);
    const { error } = await db.from('talent_work_preferences').upsert({ user_id: userId, visible_to_employers: next }, { onConflict: 'user_id' });
    setToggling(false);
    if (error) return toast({ title: tw('saveError'), description: error.message, variant: 'destructive' });
    toast({ title: next ? tw('visibleNowOn') : tw('visibleNowOff') });
    await refresh();
  };

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    try {
      const { error } = await db.from('talent_work_preferences').upsert({
        user_id: userId, desired_roles: splitList(form.desired_roles), preferred_locations: splitList(form.preferred_locations),
        contract_types: form.contract_types, work_modes: form.work_modes, open_to_relocation: form.open_to_relocation,
        available_from: form.available_from || null, experience_years: form.experience_years === '' ? null : Number(form.experience_years),
        salary_expectation: form.salary_expectation.trim() || null,
        share_skills: form.share_skills, share_languages: form.share_languages, share_availability: form.share_availability,
      }, { onConflict: 'user_id' });
      if (error) throw error;
      const { error: profileError } = await supabase.from('profiles').update({ availability: form.availability || null }).eq('id', userId);
      if (profileError) throw profileError;
      toast({ title: tw('saved') });
      await refresh();
    } catch (error: any) { toast({ title: tw('saveError'), description: error?.message, variant: 'destructive' }); } finally { setSaving(false); }
  };

  const shares: Array<[string, string]> = [['share_skills', 'shareSkills'], ['share_languages', 'shareLanguages'], ['share_availability', 'shareAvailability']];
  return (
    <div className="space-y-4">
      <Card className={visible ? 'border-primary/40' : ''}>
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <CardTitle className="flex items-center gap-2 text-base">{visible ? <Eye className="h-4 w-4 text-primary" /> : <EyeOff className="h-4 w-4 text-muted-foreground" />}<Label htmlFor="visible-employers" className="text-base">{tw('visibleTitle')}</Label></CardTitle>
            <div className="flex items-center gap-2">{toggling && <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />}<Switch id="visible-employers" checked={visible} disabled={toggling} onCheckedChange={(next) => void toggleVisible(next)} /></div>
          </div>
          <CardDescription>{tw('visibleDesc')}</CardDescription>
        </CardHeader>
        <CardContent className="pt-0 text-sm font-medium" data-testid="visibility-state">{visible ? tw('visibleOn', { date: formatDate(prefs?.visible_since) }) : tw('visibleOff')}</CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3"><CardTitle className="flex items-center gap-2 text-base"><SlidersHorizontal className="h-4 w-4 text-primary" />{tw('prefTitle')}</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={save} className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1 sm:col-span-2"><Label htmlFor="pref-roles">{tw('desiredRoles')}</Label><Input id="pref-roles" value={form.desired_roles ?? ''} onChange={(e) => setForm((s: any) => ({ ...s, desired_roles: e.target.value }))} placeholder={tw('listHint')} /></div>
            <div className="sm:col-span-2"><ToggleChips legend={tw('contractTypes')} options={CONTRACT_TYPES} value={form.contract_types ?? []} onChange={(next) => setForm((s: any) => ({ ...s, contract_types: next }))} label={(o) => tw(`ct.${o}`)} /></div>
            <div className="sm:col-span-2"><ToggleChips legend={tw('workModes')} options={WORK_MODES} value={form.work_modes ?? []} onChange={(next) => setForm((s: any) => ({ ...s, work_modes: next }))} label={(o) => tw(`wm.${o}`)} /></div>
            <div className="space-y-1 sm:col-span-2"><Label htmlFor="pref-locations">{tw('prefLocations')}</Label><Input id="pref-locations" value={form.preferred_locations ?? ''} onChange={(e) => setForm((s: any) => ({ ...s, preferred_locations: e.target.value }))} placeholder={tw('listHint')} /></div>
            <div className="flex items-center gap-2 sm:col-span-2"><Switch id="pref-relocation" checked={!!form.open_to_relocation} onCheckedChange={(next) => setForm((s: any) => ({ ...s, open_to_relocation: next }))} /><Label htmlFor="pref-relocation">{tw('relocation')}</Label></div>
            <div className="space-y-1"><Label htmlFor="pref-availability">{tw('availability')}</Label>
              <Select value={form.availability || 'unset'} onValueChange={(value) => setForm((s: any) => ({ ...s, availability: value === 'unset' ? '' : value }))}>
                <SelectTrigger id="pref-availability"><SelectValue /></SelectTrigger>
                <SelectContent><SelectItem value="unset">{tw('av.unset')}</SelectItem><SelectItem value="available">{tw('av.available')}</SelectItem><SelectItem value="open">{tw('av.open')}</SelectItem><SelectItem value="unavailable">{tw('av.unavailable')}</SelectItem></SelectContent>
              </Select>
            </div>
            <div className="space-y-1"><Label htmlFor="pref-from">{tw('availableFrom')}</Label><Input id="pref-from" type="date" value={form.available_from ?? ''} onChange={(e) => setForm((s: any) => ({ ...s, available_from: e.target.value }))} /></div>
            <div className="space-y-1"><Label htmlFor="pref-years">{tw('expYears')}</Label><Input id="pref-years" type="number" min={0} max={80} value={form.experience_years ?? ''} onChange={(e) => setForm((s: any) => ({ ...s, experience_years: e.target.value }))} /></div>
            <div className="space-y-1"><Label htmlFor="pref-salary">{tw('salary')}</Label><Input id="pref-salary" maxLength={120} value={form.salary_expectation ?? ''} onChange={(e) => setForm((s: any) => ({ ...s, salary_expectation: e.target.value }))} /><p className="text-xs text-muted-foreground">{tw('salaryPrivate')}</p></div>
            <fieldset className="space-y-2 sm:col-span-2">
              <legend className="text-sm font-medium">{tw('shareTitle')}</legend>
              <p className="text-xs text-muted-foreground">{tw('shareDesc')}</p>
              {shares.map(([field, key]) => (
                <div key={field} className="flex items-center gap-2"><Switch id={`pref-${field}`} checked={!!form[field]} onCheckedChange={(next) => setForm((s: any) => ({ ...s, [field]: next }))} /><Label htmlFor={`pref-${field}`}>{tw(key)}</Label></div>
              ))}
            </fieldset>
            <div className="sm:col-span-2"><Button type="submit" disabled={saving}>{saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}{tw('save')}</Button></div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};

export default CvPreferences;
