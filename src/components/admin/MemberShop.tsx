import MemberProfileEditor from './MemberProfileEditor';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useStaffPermissions } from '@/hooks/useStaffPermissions';
import { useConnectedT } from '@/i18n/connected';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Store, Plus } from 'lucide-react';
import { toast } from 'sonner';
export default function MemberShop({ userId, identity = 'personal' }: { userId: string; identity?: 'personal' | 'yat' }) {
  const t = useConnectedT(); const staff = useStaffPermissions();
  const [open, setOpen] = useState(false); const [name, setName] = useState('');
  const [description, setDescription] = useState(''); const [saving, setSaving] = useState(false);
  const [shop, setShop] = useState<{ name: string; description: string | null } | null>(null);
  useEffect(() => { supabase.from('marketplace_shops').select('name,description').eq('user_id', userId).eq('publication_identity', identity).maybeSingle().then(({ data }) => { setShop(data); setName(data?.name ?? ''); setDescription(data?.description ?? ''); }); }, [userId, identity]);
  const canManage = staff.isAdmin || staff.userId === userId;
  if (!canManage && !shop) return null;
  const save = async () => {
    if (!name.trim()) return;
    if (!window.confirm(t('confirmPublishContent'))) return;
    setSaving(true);
    const { error } = await supabase.from('marketplace_shops').upsert({ user_id: userId, name: name.trim(), description: description.trim() || null, publication_identity: identity }, { onConflict: 'user_id,publication_identity' });
    setSaving(false); if (error) { toast.error(t('error')); return; }
    setShop({ name, description }); setOpen(false); toast.success(t('shopSaved'));
  };
  return <section className="flex flex-wrap items-center gap-2 py-3">
    {identity === 'personal' && <MemberProfileEditor userId={userId} />}
    {shop && <Button variant="outline" asChild><Link to={`/marketplace?seller=${userId}&identity=${identity}`}><Store className="h-4 w-4 me-2" />{shop.name}</Link></Button>}
    {canManage && <>
      <Button variant="outline" onClick={() => setOpen(true)}><Store className="h-4 w-4 me-2" />{t('manageShop')}</Button>
      <Button asChild><Link to={identity === 'yat' ? '/marketplace?official=1' : `/marketplace?createFor=${userId}`}><Plus className="h-4 w-4 me-2" />{t('productAction')}</Link></Button>
    </>}
    <Dialog open={open} onOpenChange={setOpen}><DialogContent><DialogHeader><DialogTitle>{t('manageShop')}</DialogTitle></DialogHeader>
      <Label htmlFor="shop-name">{t('shopName')}</Label><Input id="shop-name" value={name} onChange={e => setName(e.target.value)} maxLength={120} />
      <Label htmlFor="shop-desc">{t('description')}</Label><Textarea id="shop-desc" value={description} onChange={e => setDescription(e.target.value)} maxLength={2000} />
      <Button onClick={save} disabled={saving || !name.trim()}>{t('saveChanges')}</Button>
    </DialogContent></Dialog>
  </section>;
}
