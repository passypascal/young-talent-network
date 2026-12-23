import React, { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Eye, Loader2, Pencil, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import DataState from '@/components/DataState';
import { useToast } from '@/hooks/use-toast';
import { useWorkT } from '@/i18n/work';
import { usePA } from '@/i18n/profileAdmin';
import { CV_CONFIG, CvFormFields, buildCvPayload, cvFormFromRow } from '@/components/work/cv/CvItems';
import type { CvTarget } from '@/lib/workMatching';
import { diffFields, type FieldChange } from '@/lib/profileAdmin';
import { ChangeList, adminHistoryKey, adminProfileKey, db } from './shared';

/** Experiences, education or achievements of a member, with the same form and rules as the member's own CV editor. */
const CvSection: React.FC<{ type: CvTarget; userId: string; rows: any[] }> = ({ type, userId, rows }) => {
  const config = CV_CONFIG[type];
  const { tw } = useWorkT();
  const { tp } = usePA();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState<any | null>(null);
  const [form, setForm] = useState<Record<string, any>>({});
  const [preview, setPreview] = useState<{ payload: Record<string, any>; changes: FieldChange[] } | null>(null);
  const [removing, setRemoving] = useState<any | null>(null);
  const [busy, setBusy] = useState(false);
  const Icon = config.icon;
  const labelOf = (field: string) => { const f = config.fields.find((x) => x.name === field); return f ? tw(f.label) : field; };
  const refresh = () => Promise.all([queryClient.invalidateQueries({ queryKey: adminProfileKey(userId) }), queryClient.invalidateQueries({ queryKey: adminHistoryKey(userId) })]);
  const fail = (error: any) => toast({ title: tp('saveError'), description: error?.message, variant: 'destructive' });

  const open = (row: any | null) => { setForm(cvFormFromRow(type, row)); setPreview(null); setEditing(row ?? {}); };
  const toPreview = (event: React.FormEvent) => {
    event.preventDefault();
    const payload = buildCvPayload(type, form);
    const changes = editing?.id ? diffFields(editing, payload) : diffFields({}, payload).filter((c) => c.to !== false);
    if (editing?.id && changes.length === 0) { toast({ title: tp('noChange') }); return; }
    setPreview({ payload, changes });
  };
  const save = async () => {
    if (!preview) return;
    setBusy(true);
    const { error } = editing?.id
      ? await db.from(config.table).update(Object.fromEntries(preview.changes.map((c) => [c.field, c.to]))).eq('id', editing.id)
      : await db.from(config.table).insert({ ...preview.payload, user_id: userId });
    setBusy(false);
    if (error) return fail(error);
    setEditing(null); setPreview(null);
    toast({ title: tp('saved'), description: tp('holderNotified') });
    await refresh();
  };
  const remove = async () => {
    if (!removing) return;
    setBusy(true);
    const { error } = await db.from(config.table).delete().eq('id', removing.id);
    setBusy(false); setRemoving(null);
    if (error) return fail(error);
    toast({ title: tp('deleted'), description: tp('restorableHint') });
    await refresh();
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-3 space-y-0 pb-3">
        <CardTitle className="flex items-center gap-2 text-base"><Icon className="h-4 w-4 text-primary" aria-hidden="true" />{tw(config.heading)}<Badge variant="secondary">{rows.length}</Badge></CardTitle>
        <Button size="sm" variant="outline" className="gap-1" onClick={() => open(null)}><Plus className="h-4 w-4" />{tw('add')}</Button>
      </CardHeader>
      <CardContent>
        <DataState empty={rows.length === 0} emptyTitle={tw(config.empty)} className="py-4">
          <ul className="divide-y">
            {rows.map((row) => (
              <li key={row.id} className="flex flex-wrap items-start justify-between gap-2 py-3">
                <div className="min-w-0">
                  <p className="font-medium">{config.title(row)}</p>
                  {config.subtitle(row) && <p className="text-sm text-muted-foreground">{config.subtitle(row)}</p>}
                  <Badge variant="outline" className="mt-1 font-normal">{tw(row.visibility === 'private' ? 'visPrivate' : row.visibility === 'employers' ? 'visEmployers' : 'visPublic')}</Badge>
                </div>
                <div className="flex gap-1">
                  <Button size="icon" variant="ghost" className="h-8 w-8" aria-label={`${tw('edit')} — ${config.title(row)}`} onClick={() => open(row)}><Pencil className="h-4 w-4" /></Button>
                  <Button size="icon" variant="ghost" className="h-8 w-8 text-destructive" aria-label={`${tw('delete')} — ${config.title(row)}`} onClick={() => setRemoving(row)}><Trash2 className="h-4 w-4" /></Button>
                </div>
              </li>
            ))}
          </ul>
        </DataState>
      </CardContent>

      <Dialog open={!!editing} onOpenChange={(o) => !o && !busy && setEditing(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>{preview ? tp('previewTitle') : `${editing?.id ? tw('edit') : tw('add')} · ${tw(config.heading)}`}</DialogTitle>
            <DialogDescription>{preview ? tp('previewItemDesc') : tp('itemDesc')}</DialogDescription>
          </DialogHeader>
          {preview ? (
            <>
              <ChangeList changes={preview.changes} label={labelOf} before={tp('before')} after={tp('after')} empty={tp('emptyValue')} hideBefore={!editing?.id} />
              <DialogFooter>
                <Button variant="outline" disabled={busy} onClick={() => setPreview(null)}>{tp('backToEdit')}</Button>
                <Button disabled={busy} onClick={() => void save()}>{busy && <Loader2 className="me-2 h-4 w-4 animate-spin" />}{tp('confirmSave')}</Button>
              </DialogFooter>
            </>
          ) : (
            <form onSubmit={toPreview} className="grid gap-3 sm:grid-cols-2">
              <CvFormFields type={type} form={form} onChange={(name, value) => setForm((s) => ({ ...s, [name]: value }))} />
              <DialogFooter className="sm:col-span-2">
                <Button type="button" variant="outline" onClick={() => setEditing(null)}>{tw('cancel')}</Button>
                <Button type="submit" className="gap-1"><Eye className="h-4 w-4" />{tp('preview')}</Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!removing} onOpenChange={(o) => !o && setRemoving(null)}>
        <AlertDialogContent>
          <AlertDialogHeader><AlertDialogTitle>{removing && tw('confirmDelete', { title: config.title(removing) })}</AlertDialogTitle><AlertDialogDescription>{tp('restorableHint')}</AlertDialogDescription></AlertDialogHeader>
          <AlertDialogFooter><AlertDialogCancel>{tw('cancel')}</AlertDialogCancel><AlertDialogAction onClick={(e) => { e.preventDefault(); void remove(); }}>{tw('delete')}</AlertDialogAction></AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
};

export default CvSection;
