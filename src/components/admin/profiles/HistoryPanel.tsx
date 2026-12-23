import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { History, Loader2, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import DataState from '@/components/DataState';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { usePA } from '@/i18n/profileAdmin';
import { restorePlan, type FieldChange, type HistoryEntry, type RestorePlan } from '@/lib/profileAdmin';
import { ChangeList, adminHistoryKey, adminProfileKey, db, showValue } from './shared';

const PAGE = 30;
const HIDDEN = ['id', 'user_id', 'created_at', 'updated_at', 'source_ref'];

/** Who changed what and when on a member's profile, with restoration of earlier values when the data still allows it. */
const HistoryPanel: React.FC<{ userId: string }> = ({ userId }) => {
  const { tp, formatDateTime } = usePA();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [limit, setLimit] = useState(PAGE);
  const [restoring, setRestoring] = useState<{ entry: HistoryEntry; plan: Exclude<RestorePlan, { kind: 'none' }> } | null>(null);
  const [busy, setBusy] = useState(false);
  const history = useQuery({
    queryKey: [...adminHistoryKey(userId), limit],
    queryFn: async () => {
      const { data, error } = await db.from('profile_change_history').select('*').eq('profile_id', userId).order('created_at', { ascending: false }).order('id').limit(limit);
      if (error) throw error;
      const rows = (data ?? []) as HistoryEntry[];
      const ids = Array.from(new Set(rows.map((r) => r.actor_id).filter(Boolean))) as string[];
      const names: Record<string, string> = {};
      if (ids.length) {
        const { data: people, error: peopleError } = await supabase.from('profiles').select('id, name').in('id', ids);
        if (peopleError) throw peopleError;
        (people ?? []).forEach((p) => { names[p.id] = p.name; });
      }
      return { rows, names };
    },
  });
  const fieldLabel = (f: string) => { const key = `f.${f}`; const label = tp(key); return label === key ? f : label; };
  const changesOf = (e: HistoryEntry): FieldChange[] => e.action === 'update'
    ? e.changed_fields.map((f) => ({ field: f, from: e.before?.[f], to: e.after?.[f] }))
    : Object.entries((e.action === 'insert' ? e.after : e.before) ?? {}).filter(([k, v]) => !HIDDEN.includes(k) && v !== null && v !== '').map(([k, v]) => (e.action === 'insert' ? { field: k, from: null, to: v } : { field: k, from: v, to: null }));

  const apply = async () => {
    if (!restoring) return;
    setBusy(true);
    const { plan } = restoring;
    const { error } = plan.kind === 'update' ? await db.from(plan.table).update(plan.values).eq('id', plan.id) : await db.from(plan.table).insert(plan.values);
    setBusy(false);
    if (error) { toast({ title: tp('restoreFailed'), description: error.message, variant: 'destructive' }); return; }
    setRestoring(null);
    toast({ title: tp('restored'), description: tp('holderNotified') });
    await Promise.all([queryClient.invalidateQueries({ queryKey: adminHistoryKey(userId) }), queryClient.invalidateQueries({ queryKey: adminProfileKey(userId) })]);
  };

  const rows = history.data?.rows ?? [];
  return (
    <Card>
      <CardHeader><CardTitle className="flex items-center gap-2 text-base"><History className="h-4 w-4 text-primary" aria-hidden="true" />{tp('tabHistory')}</CardTitle><CardDescription>{tp('historyDesc')}</CardDescription></CardHeader>
      <CardContent>
        <DataState loading={history.isLoading} error={history.isError ? (history.error as Error).message : null} onRetry={() => void history.refetch()} empty={rows.length === 0} emptyTitle={tp('noHistory')} emptyDescription={tp('noHistoryDesc')}>
          <ul className="space-y-2">
            {rows.map((e) => {
              const plan = restorePlan(e);
              return (
                <li key={e.id} className="rounded-md border p-3" data-testid="pa-history-entry">
                  <div className="flex flex-wrap items-center gap-2 text-sm">
                    <Badge variant={e.action === 'delete' ? 'destructive' : 'secondary'}>{tp(`act.${e.action}`)}</Badge>
                    <span className="font-medium">{tp(`sec.${e.section}`)}</span>
                    <span className="text-muted-foreground">{formatDateTime(e.created_at)} · {(e.actor_id && history.data?.names[e.actor_id]) || tp('unknownActor')} ({e.actor_role})</span>
                    {plan.kind !== 'none'
                      ? <Button size="sm" variant="outline" className="ms-auto gap-1" onClick={() => setRestoring({ entry: e, plan })}><RotateCcw className="h-4 w-4" />{tp('restore')}</Button>
                      : <span className="ms-auto text-xs text-muted-foreground">{tp('notRestorable')}</span>}
                  </div>
                  <details className="mt-2">
                    <summary className="cursor-pointer text-xs text-primary">{tp('showDetails')} ({changesOf(e).length})</summary>
                    <div className="mt-2"><ChangeList changes={changesOf(e)} label={fieldLabel} before={tp('before')} after={tp('after')} empty={tp('emptyValue')} /></div>
                  </details>
                </li>
              );
            })}
          </ul>
          {rows.length >= limit && <Button variant="outline" className="mt-3 w-full" onClick={() => setLimit((l) => l + PAGE)}>{tp('showMore')}</Button>}
        </DataState>
      </CardContent>

      <Dialog open={!!restoring} onOpenChange={(o) => !o && !busy && setRestoring(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
          <DialogHeader><DialogTitle>{tp('restoreTitle')}</DialogTitle><DialogDescription>{restoring?.plan.kind === 'insert' ? tp('restoreInsertDesc') : tp('restoreUpdateDesc')}</DialogDescription></DialogHeader>
          {restoring && (
            <ul className="divide-y rounded-md border text-sm">
              {Object.entries(restoring.plan.values).filter(([k, v]) => !HIDDEN.includes(k) && (restoring.plan.kind === 'update' || (v !== null && v !== ''))).map(([k, v]) => (
                <li key={k} className="flex justify-between gap-3 p-2"><span className="font-medium">{fieldLabel(k)}</span><span className="max-w-[60%] break-words text-end text-muted-foreground">{showValue(v, tp('emptyValue'))}</span></li>
              ))}
            </ul>
          )}
          <DialogFooter>
            <Button variant="outline" disabled={busy} onClick={() => setRestoring(null)}>{tp('cancel')}</Button>
            <Button disabled={busy} onClick={() => void apply()}>{busy && <Loader2 className="me-2 h-4 w-4 animate-spin" />}{tp('restore')}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
};

export default HistoryPanel;
