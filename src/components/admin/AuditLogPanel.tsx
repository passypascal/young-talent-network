import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { History } from 'lucide-react';
import { useConnectedT4 } from '@/i18n/connected4';

type Entry = { id: string; actor_id: string | null; actor_role: string | null; action: string; target_table: string; target_id: string | null; details: any; created_at: string };
const PAGE = 50;

const summarize = (e: Entry) => {
  if (!e.details) return '';
  if (e.action === 'update') return Object.entries(e.details).map(([k, v]: any) => `${k}: ${JSON.stringify(v?.from)} → ${JSON.stringify(v?.to)}`).join(' · ').slice(0, 220);
  const d = e.details; return String(d.title || d.name || d.role || d.content || d.status || '').slice(0, 120);
};

export default function AuditLogPanel() {
  const t = useConnectedT4();
  const [rows, setRows] = useState<Entry[]>([]);
  const [names, setNames] = useState<Record<string, string>>({});
  const [table, setTable] = useState('all');
  const [limit, setLimit] = useState(PAGE);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      setLoading(true);
      let q = (supabase.from('admin_audit_log') as any).select('*').order('created_at', { ascending: false }).limit(limit);
      if (table !== 'all') q = q.eq('target_table', table);
      const { data } = await q;
      const list: Entry[] = data || [];
      setRows(list);
      const ids = Array.from(new Set(list.map(r => r.actor_id).filter(Boolean))) as string[];
      if (ids.length) {
        const { data: p } = await supabase.from('profiles').select('id, name').in('id', ids);
        setNames(Object.fromEntries((p || []).map((x: any) => [x.id, x.name])));
      }
      setLoading(false);
    })();
  }, [table, limit]);

  const tables = ['user_roles', 'moderation_reports', 'verification_requests', 'profiles', 'posts', 'comments', 'events', 'communities', 'marketplace_listings', 'advertisements'];

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-4 space-y-0">
        <div>
          <CardTitle className="flex items-center gap-2 text-lg"><History className="h-5 w-5" />{t('journal')}</CardTitle>
          <p className="text-sm text-muted-foreground mt-1">{t('journalSub')}</p>
        </div>
        <Select value={table} onValueChange={(v) => { setTable(v); setLimit(PAGE); }}>
          <SelectTrigger className="w-48" aria-label={t('target')}><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t('all')}</SelectItem>
            {tables.map(x => <SelectItem key={x} value={x}>{x}</SelectItem>)}
          </SelectContent>
        </Select>
      </CardHeader>
      <CardContent className="space-y-2">
        {!loading && rows.length === 0 && <p className="text-sm text-muted-foreground py-6 text-center">{t('empty')}</p>}
        {rows.map(r => (
          <div key={r.id} className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-3 border rounded-md p-2 text-sm">
            <span className="text-xs text-muted-foreground w-36 shrink-0">{new Date(r.created_at).toLocaleString()}</span>
            <span className="font-medium w-40 shrink-0 truncate">{(r.actor_id && names[r.actor_id]) || '—'} <Badge variant="outline" className="ml-1">{t(r.actor_role || 'admin')}</Badge></span>
            <Badge variant={r.action === 'delete' ? 'destructive' : 'secondary'} className="w-fit">{t(r.action)}</Badge>
            <span className="text-xs font-mono">{r.target_table}</span>
            <span className="text-xs text-muted-foreground truncate flex-1" title={summarize(r)}>{summarize(r)}</span>
          </div>
        ))}
        {rows.length >= limit && <Button variant="outline" className="w-full" onClick={() => setLimit(l => l + PAGE)}>{t('more')}</Button>}
      </CardContent>
    </Card>
  );
}
