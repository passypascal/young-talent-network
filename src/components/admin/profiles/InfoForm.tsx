import React, { useEffect, useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Eye, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { usePA } from '@/i18n/profileAdmin';
import { PROFILE_FORM_FIELDS, diffFields, profileToForm, validateProfileForm, type FieldChange, type ProfileForm, type ProfileFormField } from '@/lib/profileAdmin';
import { ChangeList, adminHistoryKey, adminProfileKey, db } from './shared';

const LONG: ProfileFormField[] = ['bio', 'about_me'];
const TYPES: Partial<Record<ProfileFormField, string>> = { website: 'url', birthday: 'date', phone: 'tel' };

/** Profile information of a member, edited by the super administrator with a preview before saving. */
const InfoForm: React.FC<{ userId: string; profile: Record<string, any> }> = ({ userId, profile }) => {
  const { tp } = usePA();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const stored = useMemo(() => profileToForm(profile), [profile]);
  const [form, setForm] = useState<ProfileForm>(stored);
  const [errors, setErrors] = useState<Partial<Record<ProfileFormField, string>>>({});
  const [preview, setPreview] = useState<{ values: Record<string, any>; changes: FieldChange[] } | null>(null);
  const [saving, setSaving] = useState(false);
  useEffect(() => { setForm(stored); setErrors({}); }, [stored]);

  const openPreview = (event: React.FormEvent) => {
    event.preventDefault();
    const result = validateProfileForm(form);
    setErrors(result.errors);
    if (!result.values) return;
    const changes = diffFields(validateProfileForm(stored).values ?? profile, result.values);
    if (changes.length === 0) { toast({ title: tp('noChange') }); return; }
    setPreview({ values: Object.fromEntries(changes.map((c) => [c.field, c.to])), changes });
  };

  const save = async () => {
    if (!preview) return;
    setSaving(true);
    const { error } = await db.from('profiles').update(preview.values).eq('id', userId);
    setSaving(false);
    if (error) { toast({ title: tp('saveError'), description: error.message, variant: 'destructive' }); return; }
    setPreview(null);
    toast({ title: tp('saved'), description: tp('holderNotified') });
    await Promise.all([queryClient.invalidateQueries({ queryKey: adminProfileKey(userId) }), queryClient.invalidateQueries({ queryKey: adminHistoryKey(userId) })]);
  };

  return (
    <Card>
      <CardHeader><CardTitle className="text-base">{tp('tabInfo')}</CardTitle><CardDescription>{tp('infoDesc')}</CardDescription></CardHeader>
      <CardContent>
        <form onSubmit={openPreview} noValidate className="grid gap-3 sm:grid-cols-2">
          {PROFILE_FORM_FIELDS.map((f) => {
            const id = `pa-${f}`; const error = errors[f];
            return (
              <div key={f} className={`space-y-1 ${LONG.includes(f) ? 'sm:col-span-2' : ''}`}>
                <Label htmlFor={id}>{tp(`f.${f}`)}{f === 'name' ? ' *' : ''}</Label>
                {LONG.includes(f)
                  ? <Textarea id={id} rows={f === 'bio' ? 2 : 4} value={form[f]} aria-invalid={!!error} aria-describedby={error ? `${id}-err` : undefined} onChange={(e) => setForm((s) => ({ ...s, [f]: e.target.value }))} />
                  : <Input id={id} type={TYPES[f] ?? 'text'} value={form[f]} aria-invalid={!!error} aria-describedby={error ? `${id}-err` : undefined} onChange={(e) => setForm((s) => ({ ...s, [f]: e.target.value }))} />}
                {f === 'languages' && !error && <p className="text-xs text-muted-foreground">{tp('languagesHint')}</p>}
                {error && <p id={`${id}-err`} role="alert" className="text-xs text-destructive">{tp(error)}</p>}
              </div>
            );
          })}
          <div className="flex flex-wrap gap-2 sm:col-span-2">
            <Button type="submit" className="gap-1"><Eye className="h-4 w-4" />{tp('preview')}</Button>
            <Button type="button" variant="outline" onClick={() => { setForm(stored); setErrors({}); }}>{tp('reset')}</Button>
          </div>
        </form>
      </CardContent>

      <Dialog open={!!preview} onOpenChange={(open) => !open && !saving && setPreview(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader><DialogTitle>{tp('previewTitle')}</DialogTitle><DialogDescription>{tp('previewDesc', { name: profile.name || '—' })}</DialogDescription></DialogHeader>
          {preview && <ChangeList changes={preview.changes} label={(f) => tp(`f.${f}`)} before={tp('before')} after={tp('after')} empty={tp('emptyValue')} />}
          <DialogFooter>
            <Button variant="outline" disabled={saving} onClick={() => setPreview(null)}>{tp('backToEdit')}</Button>
            <Button disabled={saving} onClick={() => void save()}>{saving && <Loader2 className="me-2 h-4 w-4 animate-spin" />}{tp('confirmSave')}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
};

export default InfoForm;
