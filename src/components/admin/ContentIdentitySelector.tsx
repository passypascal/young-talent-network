import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useStaffPermissions } from '@/hooks/useStaffPermissions';
import { ContentIdentity } from '@/lib/contentIdentity';
import { useConnectedT } from '@/i18n/connected';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

export default function ContentIdentitySelector({ value, onChange }: { value: ContentIdentity; onChange: (value: ContentIdentity) => void }) {
  const { isAdmin } = useStaffPermissions();
  const t = useConnectedT();
  const [search, setSearch] = useState('');
  const [members, setMembers] = useState<{ id: string; name: string }[]>([]);
  const [memberMode, setMemberMode] = useState(!!value.ownerId);
  const [selectedName, setSelectedName] = useState('');
  useEffect(() => {
    if (value.ownerId === null) return;
    setMemberMode(true);
    if (value.ownerId) supabase.from('profiles').select('name').eq('id', value.ownerId).maybeSingle().then(({ data }) => setSelectedName(data?.name ?? ''));
  }, [value.ownerId]);
  useEffect(() => {
    if (!isAdmin || !memberMode || search.trim().length < 2) { setMembers([]); return; }
    let active = true;
    const timer = setTimeout(async () => {
      const { data } = await supabase.from('profiles').select('id,name').ilike('name', `%${search.trim().replace(/[%_,()]/g, '')}%`).limit(12);
      if (active) setMembers(data ?? []);
    }, 300);
    return () => { active = false; clearTimeout(timer); };
  }, [search, memberMode, isAdmin]);
  if (!isAdmin) return null;
  return <div className="space-y-2">
    <Label>{t('identity')}</Label>
    <Select value={memberMode ? 'member' : value.identity} onValueChange={v => {
      setMemberMode(v === 'member'); setSelectedName('');
      onChange({ identity: v === 'member' ? 'personal' : v as ContentIdentity['identity'], ownerId: v === 'member' ? '' : null });
    }}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>
      <SelectItem value="personal">{t('personalIdentity')}</SelectItem>
      <SelectItem value="admin">{t('adminIdentity')}</SelectItem>
      <SelectItem value="yat">{t('yatIdentity')}</SelectItem>
      <SelectItem value="member">{t('memberIdentity')}</SelectItem>
    </SelectContent></Select>
    {memberMode && <>
      <Input aria-label={t('findMember')} placeholder={t('findMember')} value={search} onChange={e => setSearch(e.target.value)} />
      {value.ownerId && <p className="text-sm text-primary">{selectedName || t('memberIdentity')}</p>}
      {members.length > 0 && <div className="max-h-40 overflow-y-auto border rounded-md">{members.map(m => <Button type="button" key={m.id} variant="ghost" className="w-full justify-start" onClick={() => { onChange({ identity: 'personal', ownerId: m.id }); setSelectedName(m.name); setSearch(''); }}>{m.name}</Button>)}</div>}
    </>}
  </div>;
}
