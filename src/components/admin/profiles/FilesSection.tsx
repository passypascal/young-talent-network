import React, { useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { ExternalLink, FileText, ImageIcon, Loader2, Trash2, Upload, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import DataState from '@/components/DataState';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { usePA } from '@/i18n/profileAdmin';
import { mediaTypeForFile, uploadAccept, uploadMaxMb, validateUpload, type UploadKind } from '@/lib/profileAdmin';
import { adminHistoryKey, adminProfileKey, db } from './shared';

const BUCKET = 'profile-files';
const formatSize = (bytes: number) => (bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`);

/** A chosen file is checked and previewed first; nothing is sent until the super administrator confirms. */
function usePickedFile(kind: UploadKind) {
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!file) { setUrl(null); return; }
    const objectUrl = URL.createObjectURL(file);
    setUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [file]);
  const pick = (picked: File | null) => {
    if (!picked) { setFile(null); setError(null); return; }
    const problem = validateUpload(kind, picked);
    setError(problem); setFile(problem ? null : picked);
  };
  return { file, error, url, pick };
}

async function uploadFor(actorId: string, userId: string, file: File): Promise<string> {
  const safe = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(-80);
  const path = `${actorId}/managed-profiles/${userId}/${crypto.randomUUID()}-${safe}`;
  const { error } = await supabase.storage.from(BUCKET).upload(path, file, { contentType: file.type || undefined });
  if (error) throw error;
  return supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
}

const PhotoField: React.FC<{ field: 'avatar_url' | 'cover_photo_url'; actorId: string; userId: string; current: string | null; onDone: () => Promise<unknown> }> = ({ field, actorId, userId, current, onDone }) => {
  const { tp } = usePA();
  const { toast } = useToast();
  const picked = usePickedFile('photo');
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const shape = field === 'avatar_url' ? 'h-24 w-24 rounded-full' : 'h-24 w-full max-w-sm rounded-md';
  const clear = () => { picked.pick(null); if (input.current) input.current.value = ''; };
  const save = async () => {
    if (!picked.file) return;
    setBusy(true);
    try {
      const url = await uploadFor(actorId, userId, picked.file);
      const { error } = await db.from('profiles').update({ [field]: url }).eq('id', userId);
      if (error) throw error;
      clear();
      toast({ title: tp('saved'), description: tp('holderNotified') });
      await onDone();
    } catch (e: any) { toast({ title: tp('uploadFailed'), description: e?.message, variant: 'destructive' }); } finally { setBusy(false); }
  };
  const shown = picked.url ?? current;
  return (
    <div className="space-y-2">
      <Label htmlFor={`pa-file-${field}`}>{tp(`f.${field}`)}</Label>
      {shown ? <img src={shown} alt={picked.url ? tp('previewOf', { name: tp(`f.${field}`) }) : tp(`f.${field}`)} className={`${shape} border object-cover`} />
        : <div className={`${shape} flex items-center justify-center border border-dashed text-muted-foreground`}><ImageIcon className="h-6 w-6" aria-hidden="true" /></div>}
      <Input ref={input} id={`pa-file-${field}`} type="file" accept={uploadAccept('photo')} disabled={busy} aria-describedby={`pa-file-${field}-hint`} onChange={(e) => picked.pick(e.target.files?.[0] ?? null)} />
      <p id={`pa-file-${field}-hint`} className="text-xs text-muted-foreground">{tp('photoRules', { max: String(uploadMaxMb('photo')) })}</p>
      {picked.error && <p role="alert" className="text-sm text-destructive">{tp(picked.error, { max: String(uploadMaxMb('photo')) })}</p>}
      {picked.file && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">{tp('notSavedYet')} · {picked.file.name} · {formatSize(picked.file.size)}</span>
          <Button size="sm" disabled={busy} onClick={() => void save()}>{busy ? <Loader2 className="me-1 h-4 w-4 animate-spin" /> : <Upload className="me-1 h-4 w-4" />}{tp('savePhoto')}</Button>
          <Button size="sm" variant="ghost" disabled={busy} onClick={clear}><X className="me-1 h-4 w-4" />{tp('cancel')}</Button>
        </div>
      )}
    </div>
  );
};

/** Photos, CV and supporting documents of a member. */
const FilesSection: React.FC<{ userId: string; actorId: string; profile: Record<string, any>; documents: any[] }> = ({ userId, actorId, profile, documents }) => {
  const { tp, formatDateTime } = usePA();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const picked = usePickedFile('document');
  const input = useRef<HTMLInputElement>(null);
  const [category, setCategory] = useState('cv');
  const [title, setTitle] = useState('');
  const [busy, setBusy] = useState(false);
  const [removing, setRemoving] = useState<any | null>(null);
  const refresh = () => Promise.all([queryClient.invalidateQueries({ queryKey: adminProfileKey(userId) }), queryClient.invalidateQueries({ queryKey: adminHistoryKey(userId) })]);
  const clear = () => { picked.pick(null); setTitle(''); if (input.current) input.current.value = ''; };

  const addDocument = async () => {
    if (!picked.file) return;
    setBusy(true);
    try {
      const url = await uploadFor(actorId, userId, picked.file);
      const { error } = await db.from('talent_media').insert({ user_id: userId, media_type: mediaTypeForFile(picked.file), url, title: title.trim() || picked.file.name, category });
      if (error) throw error;
      clear();
      toast({ title: tp('saved'), description: tp('holderNotified') });
      await refresh();
    } catch (e: any) { toast({ title: tp('uploadFailed'), description: e?.message, variant: 'destructive' }); } finally { setBusy(false); }
  };
  const remove = async () => {
    if (!removing) return;
    const { error } = await db.from('talent_media').delete().eq('id', removing.id);
    setRemoving(null);
    if (error) { toast({ title: tp('saveError'), description: error.message, variant: 'destructive' }); return; }
    toast({ title: tp('deleted'), description: tp('restorableHint') });
    await refresh();
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader><CardTitle className="text-base">{tp('photos')}</CardTitle><CardDescription>{tp('photosDesc')}</CardDescription></CardHeader>
        <CardContent className="grid gap-6 sm:grid-cols-2">
          <PhotoField field="avatar_url" actorId={actorId} userId={userId} current={profile.avatar_url} onDone={refresh} />
          <PhotoField field="cover_photo_url" actorId={actorId} userId={userId} current={profile.cover_photo_url} onDone={refresh} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">{tp('documents')}</CardTitle><CardDescription>{tp('documentsDesc')}</CardDescription></CardHeader>
        <CardContent className="space-y-4">
          <p className="rounded-md border border-dashed p-3 text-xs text-muted-foreground">{tp('publicLinkNote')}</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <Label htmlFor="pa-doc-kind">{tp('docKind')}</Label>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger id="pa-doc-kind"><SelectValue /></SelectTrigger>
                <SelectContent><SelectItem value="cv">{tp('docCv')}</SelectItem><SelectItem value="document">{tp('docOther')}</SelectItem></SelectContent>
              </Select>
            </div>
            <div className="space-y-1"><Label htmlFor="pa-doc-title">{tp('docTitle')}</Label><Input id="pa-doc-title" maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} /></div>
            <div className="space-y-1 sm:col-span-2">
              <Label htmlFor="pa-doc-file">{tp('docFile')}</Label>
              <Input ref={input} id="pa-doc-file" type="file" accept={uploadAccept('document')} disabled={busy} aria-describedby="pa-doc-hint" onChange={(e) => picked.pick(e.target.files?.[0] ?? null)} />
              <p id="pa-doc-hint" className="text-xs text-muted-foreground">{tp('docRules', { max: String(uploadMaxMb('document')) })}</p>
              {picked.error && <p role="alert" className="text-sm text-destructive">{tp(picked.error, { max: String(uploadMaxMb('document')) })}</p>}
            </div>
          </div>
          {picked.file && (
            <div className="flex flex-wrap items-center gap-3 rounded-md border p-3" data-testid="pa-doc-preview">
              {picked.file.type.startsWith('image/') && picked.url ? <img src={picked.url} alt={tp('previewOf', { name: picked.file.name })} className="h-16 w-16 rounded border object-cover" /> : <FileText className="h-8 w-8 text-muted-foreground" aria-hidden="true" />}
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{picked.file.name}</p>
                <p className="text-xs text-muted-foreground">{formatSize(picked.file.size)} · {tp('notSavedYet')}</p>
                {picked.url && <a href={picked.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs text-primary underline"><ExternalLink className="h-3 w-3" />{tp('openPreview')}</a>}
              </div>
              <Button size="sm" disabled={busy} onClick={() => void addDocument()}>{busy ? <Loader2 className="me-1 h-4 w-4 animate-spin" /> : <Upload className="me-1 h-4 w-4" />}{tp('addDocument')}</Button>
              <Button size="sm" variant="ghost" disabled={busy} onClick={clear}>{tp('cancel')}</Button>
            </div>
          )}
          <DataState empty={documents.length === 0} emptyTitle={tp('noDocuments')} className="py-4">
            <ul className="divide-y">
              {documents.map((doc) => (
                <li key={doc.id} className="flex items-center justify-between gap-2 py-2">
                  <div className="min-w-0">
                    <a href={doc.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 truncate text-sm font-medium text-primary underline"><FileText className="h-4 w-4 shrink-0" />{doc.title || doc.url}</a>
                    <p className="text-xs text-muted-foreground">{doc.category === 'cv' ? tp('docCv') : tp('docOther')} · {formatDateTime(doc.created_at)}</p>
                  </div>
                  <Button size="icon" variant="ghost" className="h-8 w-8 text-destructive" aria-label={`${tp('delete')} — ${doc.title || ''}`} onClick={() => setRemoving(doc)}><Trash2 className="h-4 w-4" /></Button>
                </li>
              ))}
            </ul>
          </DataState>
        </CardContent>
      </Card>

      <AlertDialog open={!!removing} onOpenChange={(o) => !o && setRemoving(null)}>
        <AlertDialogContent>
          <AlertDialogHeader><AlertDialogTitle>{tp('deleteDocTitle', { title: removing?.title || '' })}</AlertDialogTitle><AlertDialogDescription>{tp('restorableHint')}</AlertDialogDescription></AlertDialogHeader>
          <AlertDialogFooter><AlertDialogCancel>{tp('cancel')}</AlertDialogCancel><AlertDialogAction onClick={(e) => { e.preventDefault(); void remove(); }}>{tp('delete')}</AlertDialogAction></AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default FilesSection;
