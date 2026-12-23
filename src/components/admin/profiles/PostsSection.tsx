import React, { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Eye, FileText, Loader2, Pencil, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import DataState from '@/components/DataState';
import { useToast } from '@/hooks/use-toast';
import { usePA } from '@/i18n/profileAdmin';
import { adminProfileKey, db } from './shared';

const MAX = 5000;

/** Posts of a member. A new post appears under the member's name, so it is always shown before it is published. */
const PostsSection: React.FC<{ userId: string; name: string; posts: any[] }> = ({ userId, name, posts }) => {
  const { tp, formatDateTime } = usePA();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState<any | null>(null);
  const [content, setContent] = useState('');
  const [preview, setPreview] = useState(false);
  const [removing, setRemoving] = useState<any | null>(null);
  const [busy, setBusy] = useState(false);
  const refresh = () => queryClient.invalidateQueries({ queryKey: adminProfileKey(userId) });
  const fail = (error: any) => toast({ title: tp('saveError'), description: error?.message, variant: 'destructive' });
  const open = (post: any | null) => { setContent(post?.content ?? ''); setPreview(false); setEditing(post ?? {}); };

  const save = async () => {
    setBusy(true);
    const { error } = editing?.id
      ? await db.from('posts').update({ content: content.trim() }).eq('id', editing.id)
      : await db.from('posts').insert({ user_id: userId, content: content.trim(), publication_identity: 'personal' });
    setBusy(false);
    if (error) return fail(error);
    setEditing(null);
    toast({ title: tp('saved') });
    await refresh();
  };
  const remove = async () => {
    if (!removing) return;
    setBusy(true);
    const { error } = await db.from('posts').delete().eq('id', removing.id);
    setBusy(false); setRemoving(null);
    if (error) return fail(error);
    toast({ title: tp('deleted') });
    await refresh();
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-3 space-y-0 pb-3">
        <CardTitle className="flex items-center gap-2 text-base"><FileText className="h-4 w-4 text-primary" aria-hidden="true" />{tp('posts')}<Badge variant="secondary">{posts.length}</Badge></CardTitle>
        <Button size="sm" variant="outline" className="gap-1" onClick={() => open(null)}><Plus className="h-4 w-4" />{tp('addPost')}</Button>
      </CardHeader>
      <CardContent>
        <p className="mb-2 text-xs text-muted-foreground">{tp('postsNote')}</p>
        <DataState empty={posts.length === 0} emptyTitle={tp('noPosts')} className="py-4">
          <ul className="divide-y">
            {posts.map((post) => (
              <li key={post.id} className="flex items-start justify-between gap-2 py-3">
                <div className="min-w-0">
                  <p className="line-clamp-2 whitespace-pre-wrap break-words text-sm">{post.content}</p>
                  <p className="mt-1 text-xs text-muted-foreground">{formatDateTime(post.created_at)} · {post.status}</p>
                </div>
                <div className="flex shrink-0 gap-1">
                  <Button size="icon" variant="ghost" className="h-8 w-8" aria-label={tp('editPost')} onClick={() => open(post)}><Pencil className="h-4 w-4" /></Button>
                  <Button size="icon" variant="ghost" className="h-8 w-8 text-destructive" aria-label={tp('deletePost')} onClick={() => setRemoving(post)}><Trash2 className="h-4 w-4" /></Button>
                </div>
              </li>
            ))}
          </ul>
        </DataState>
      </CardContent>

      <Dialog open={!!editing} onOpenChange={(o) => !o && !busy && setEditing(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>{preview ? tp('previewTitle') : editing?.id ? tp('editPost') : tp('addPost')}</DialogTitle>
            <DialogDescription>{preview ? (editing?.id ? tp('postEditWarn', { name }) : tp('postPublishWarn', { name })) : tp('postDesc', { name })}</DialogDescription>
          </DialogHeader>
          {preview ? (
            <>
              <div className="rounded-md border bg-muted/30 p-3"><p className="text-xs font-medium text-muted-foreground">{name}</p><p className="mt-1 whitespace-pre-wrap break-words text-sm">{content.trim()}</p></div>
              <DialogFooter>
                <Button variant="outline" disabled={busy} onClick={() => setPreview(false)}>{tp('backToEdit')}</Button>
                <Button disabled={busy} onClick={() => void save()}>{busy && <Loader2 className="me-2 h-4 w-4 animate-spin" />}{editing?.id ? tp('confirmSave') : tp('confirmPublish')}</Button>
              </DialogFooter>
            </>
          ) : (
            <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); if (content.trim() && content.trim() !== (editing?.content ?? '')) setPreview(true); else toast({ title: tp('noChange') }); }}>
              <div className="space-y-1">
                <Label htmlFor="pa-post-content">{tp('postContent')}</Label>
                <Textarea id="pa-post-content" rows={6} maxLength={MAX} required value={content} onChange={(e) => setContent(e.target.value)} />
                <p className="text-end text-xs text-muted-foreground">{content.length} / {MAX}</p>
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setEditing(null)}>{tp('cancel')}</Button>
                <Button type="submit" className="gap-1"><Eye className="h-4 w-4" />{tp('preview')}</Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!removing} onOpenChange={(o) => !o && setRemoving(null)}>
        <AlertDialogContent>
          <AlertDialogHeader><AlertDialogTitle>{tp('deletePostTitle')}</AlertDialogTitle><AlertDialogDescription>{tp('deletePostDesc')}</AlertDialogDescription></AlertDialogHeader>
          <AlertDialogFooter><AlertDialogCancel>{tp('cancel')}</AlertDialogCancel><AlertDialogAction onClick={(e) => { e.preventDefault(); void remove(); }}>{tp('delete')}</AlertDialogAction></AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
};

export default PostsSection;
