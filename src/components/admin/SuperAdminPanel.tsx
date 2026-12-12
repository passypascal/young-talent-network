import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Loader2, Pencil, Plus, Trash2, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { PUBLIC_PROFILE_COLUMNS } from '@/lib/profileContact';

// Sections the super admin can edit. Access is enforced by the database (is_super_admin policies).
const SECTIONS: { table: string; label: string; titleField: string; columns?: string }[] = [
  { table: 'profiles', label: 'Profils des abonnés', titleField: 'name', columns: PUBLIC_PROFILE_COLUMNS },
  { table: 'yat_categories', label: 'Catégories', titleField: 'name_fr' },
  { table: 'yat_subcategories', label: 'Sous-catégories', titleField: 'name_fr' },
  { table: 'posts', label: 'YAT — Publications', titleField: 'content' },
  { table: 'job_postings', label: 'YAT Work — Offres', titleField: 'title' },
  { table: 'talent_requests', label: 'YAT Work — Demandes de talents', titleField: 'title' },
  { table: 'events', label: 'YAT Event', titleField: 'title' },
  { table: 'courses', label: 'YAT Learning', titleField: 'title' },
  { table: 'organization_profiles', label: 'YAT Organisation', titleField: 'company_name' },
  { table: 'agent_profiles', label: 'Agents', titleField: 'agency_name' },
  { table: 'communities', label: 'Communautés', titleField: 'name' },
  { table: 'marketplace_listings', label: 'Marketplace', titleField: 'title' },
  { table: 'talent_media', label: 'Médias / Portfolio', titleField: 'title' },
  { table: 'music_tracks', label: 'YAT Musique', titleField: 'title' },
  { table: 'advertisements', label: 'Espaces publicitaires', titleField: 'title' },
];
const READONLY = new Set(['id', 'created_at', 'updated_at']);

type Row = Record<string, any>;

export default function SuperAdminPanel() {
  const initialParams = new URLSearchParams(window.location.search);
  const [table, setTable] = useState(() => SECTIONS.some(x => x.table === initialParams.get('section')) ? initialParams.get('section')! : SECTIONS[0].table);
  const section = SECTIONS.find(s => s.table === table)!;
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [edit, setEdit] = useState<Row | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [newField, setNewField] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    let q = (supabase.from(table as any) as any).select(section.columns || '*').limit(50);
    if (search.trim()) q = q.ilike(section.titleField, `%${search.trim()}%`);
    const { data, error } = await q.order('created_at', { ascending: false });
    if (error) toast.error(error.message);
    setRows(data || []);
    setLoading(false);
  };
  useEffect(() => { load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [table]);

  const openNew = () => {
    const template: Row = {};
    Object.keys(rows[0] || { [section.titleField]: '' }).forEach(k => { if (!READONLY.has(k)) template[k] = null; });
    if (table === 'advertisements') { template.placement = initialParams.get('placement') || 'banner'; template.is_active = true; }
    setEdit(template); setIsNew(true);
  };

  const parse = (v: any, orig: any) => {
    if (typeof v !== 'string') return v;
    if (v === '') return null;
    if (Array.isArray(orig) || (orig && typeof orig === 'object')) { try { return JSON.parse(v); } catch { return v; } }
    if (typeof orig === 'number') return Number(v);
    if (typeof orig === 'boolean') return v === 'true';
    return v;
  };

  const save = async () => {
    if (!edit) return;
    if (!confirm(isNew ? 'Confirmer la création de cet élément ?' : `Confirmer la modification de « ${edit[section.titleField] ?? edit.id} » ?`)) return;
    setSaving(true);
    const source = isNew ? {} : rows.find(r => r.id === edit.id) || {};
    const payload: Row = {};
    Object.entries(edit).forEach(([k, v]) => { if (!READONLY.has(k)) payload[k] = parse(v, (source as Row)[k]); });
    const t = supabase.from(table as any) as any;
    const { error } = isNew ? await t.insert(payload) : await t.update(payload).eq('id', edit.id);
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success(isNew ? 'Élément créé' : 'Modifications enregistrées');
    setEdit(null); load();
  };

  const remove = async (id: string) => {
    if (!confirm('Supprimer définitivement cet élément ?')) return;
    const { error } = await (supabase.from(table as any) as any).delete().eq('id', id);
    if (error) return toast.error(error.message);
    toast.success('Supprimé'); load();
  };

  const upload = async (field: string, file: File) => {
    setUploading(field);
    const path = `superadmin/${table}/${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
    const { error } = await supabase.storage.from('profile-files').upload(path, file, { contentType: file.type });
    setUploading(null);
    if (error) return toast.error(error.message);
    const { data } = supabase.storage.from('profile-files').getPublicUrl(path);
    setEdit(e => ({ ...e!, [field]: data.publicUrl }));
  };

  const display = (v: any) => (v === null || v === undefined ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v));
  const isImageField = (k: string) => /(_url|^image|thumbnail|cover|avatar|logo)/.test(k) && !/link_url|website/.test(k);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Super administrateur — modifier et créer partout</CardTitle>
        <p className="text-sm text-muted-foreground">Toutes les sections de YAT sont modifiables. Chaque changement est inscrit dans le journal.</p>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex flex-wrap gap-2">
          <Select value={table} onValueChange={v => { setTable(v); setSearch(''); }}>
            <SelectTrigger className="w-64"><SelectValue /></SelectTrigger>
            <SelectContent>{SECTIONS.map(s => <SelectItem key={s.table} value={s.table}>{s.label}</SelectItem>)}</SelectContent>
          </Select>
          <Input className="w-56" placeholder="Rechercher…" value={search} onChange={e => setSearch(e.target.value)} onKeyDown={e => e.key === 'Enter' && load()} />
          <Button variant="outline" onClick={load}>Rechercher</Button>
          <Button onClick={openNew}><Plus className="h-4 w-4 mr-1" />Ajouter</Button>
        </div>
        {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : rows.length === 0 ? <p className="text-sm text-muted-foreground">Aucun élément.</p> : (
          <div className="divide-y border rounded-md">
            {rows.map(r => (
              <div key={r.id} className="flex items-center gap-3 p-2">
                {(r.avatar_url || r.image_url || r.thumbnail_url || r.cover_url) && <img src={r.avatar_url || r.image_url || r.thumbnail_url || r.cover_url} alt="" className="h-9 w-9 rounded object-cover" />}
                <span className="flex-1 truncate text-sm">{display(r[section.titleField]) || r.id}</span>
                <Button size="sm" variant="ghost" aria-label="Modifier" onClick={() => { setEdit({ ...r }); setIsNew(false); }}><Pencil className="h-4 w-4" /></Button>
                <Button size="sm" variant="ghost" aria-label="Supprimer" onClick={() => remove(r.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
              </div>
            ))}
          </div>
        )}
      </CardContent>

      <Dialog open={!!edit} onOpenChange={o => !o && setEdit(null)}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{isNew ? 'Nouvel élément' : 'Modifier'} — {section.label}</DialogTitle></DialogHeader>
          {edit && (
            <div className="space-y-3">
              {Object.keys(edit).filter(k => !READONLY.has(k)).map(k => (
                <div key={k}>
                  <Label className="text-xs">{k}</Label>
                  {isImageField(k) ? (
                    <div className="flex gap-2 items-center">
                      {edit[k] && <img src={edit[k]} alt="" className="h-12 w-12 rounded object-cover border" />}
                      <Input value={display(edit[k])} onChange={e => setEdit({ ...edit, [k]: e.target.value })} />
                      <label className="cursor-pointer">
                        <input type="file" accept="image/*" className="hidden" onChange={e => { const f = e.target.files?.[0]; if (f) upload(k, f); }} />
                        <span className="inline-flex items-center border rounded-md px-2 py-2 text-xs">{uploading === k ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}</span>
                      </label>
                    </div>
                  ) : display(edit[k]).length > 60 ? (
                    <Textarea rows={3} value={display(edit[k])} onChange={e => setEdit({ ...edit, [k]: e.target.value })} />
                  ) : (
                    <Input value={display(edit[k])} onChange={e => setEdit({ ...edit, [k]: e.target.value })} />
                  )}
                </div>
              ))}
              <div className="flex gap-2 pt-2 border-t">
                <Input placeholder="Ajouter une information manquante (nom du champ)" value={newField} onChange={e => setNewField(e.target.value)} />
                <Button variant="outline" onClick={() => { if (newField.trim()) { setEdit({ ...edit, [newField.trim()]: '' }); setNewField(''); } }}>Ajouter le champ</Button>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setEdit(null)}>Annuler</Button>
            <Button onClick={save} disabled={saving}>{saving && <Loader2 className="h-4 w-4 animate-spin mr-1" />}Enregistrer</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
