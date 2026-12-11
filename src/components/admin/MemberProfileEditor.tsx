import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useStaffPermissions } from '@/hooks/useStaffPermissions';
import { useConnectedT } from '@/i18n/connected';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Pencil, Upload, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
export default function MemberProfileEditor({ userId }: { userId: string }) {
  const staff = useStaffPermissions(); const t = useConnectedT();
  const [open, setOpen] = useState(false); const [saving, setSaving] = useState(false);
  const [patch, setPatch] = useState({ name: '', bio: '', city: '', country: '', avatar_url: '', cover_photo_url: '' });
  if (!staff.isAdmin) return null;
  const start = async () => {
    const { data, error } = await supabase.from('profiles').select('name,bio,city,country,avatar_url,cover_photo_url').eq('id', userId).single();
    if (error) { toast.error(t('error')); return; }
    setPatch({ name: data.name, bio: data.bio ?? '', city: data.city ?? '', country: data.country ?? '', avatar_url: data.avatar_url ?? '', cover_photo_url: data.cover_photo_url ?? '' }); setOpen(true);
  };
  const upload = async (file: File, field: 'avatar_url' | 'cover_photo_url') => {
    if (!staff.userId || !file.type.startsWith('image/') || file.size > 10 * 1024 * 1024) { toast.error(t('error')); return; }
    setSaving(true);
    const path = `${staff.userId}/managed-profiles/${crypto.randomUUID()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
    const { error } = await supabase.storage.from('profile-files').upload(path, file, { contentType: file.type });
    if (error) toast.error(t('error'));
    else { const { data } = supabase.storage.from('profile-files').getPublicUrl(path); setPatch(p => ({ ...p, [field]: data.publicUrl })); }
    setSaving(false);
  };
  const save = async () => {
    setSaving(true); const { error } = await supabase.from('profiles').update(patch).eq('id', userId);
    setSaving(false); if (error) { toast.error(t('error')); return; }
    setOpen(false); toast.success(t('profileUpdated')); window.location.reload();
  };
  return <><Button variant="outline" onClick={start}><Pencil className="h-4 w-4 me-2" />{t('profileAction')}</Button>
    <Dialog open={open} onOpenChange={setOpen}><DialogContent className="max-h-[85dvh] overflow-y-auto"><DialogHeader><DialogTitle>{t('profileAction')}</DialogTitle></DialogHeader>
      {Object.entries(patch).map(([key,value]) => <div key={key} className="space-y-1"><Label htmlFor={`member-${key}`}>{key === 'name' ? t('name') : key === 'bio' ? t('description') : key}</Label>
        {key === 'bio' ? <Textarea id={`member-${key}`} value={value} onChange={e => setPatch(p => ({ ...p, [key]: e.target.value }))} /> : <Input id={`member-${key}`} value={value} onChange={e => setPatch(p => ({ ...p, [key]: e.target.value }))} />}
        {(key === 'avatar_url' || key === 'cover_photo_url') && <label className="inline-flex gap-2 items-center text-sm cursor-pointer"><Upload className="h-4 w-4" /><input type="file" accept="image/*" disabled={saving} onChange={e => { const file=e.target.files?.[0]; if(file) upload(file,key); }} /></label>}
      </div>)}<Button onClick={save} disabled={saving || !patch.name.trim()}>{saving && <Loader2 className="h-4 w-4 animate-spin me-1" />}{t('saveChanges')}</Button>
    </DialogContent></Dialog>
  </>;
}
