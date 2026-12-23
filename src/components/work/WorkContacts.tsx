import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { MessageCircle } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import DataState from '@/components/DataState';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useWorkT } from '@/i18n/work';
import { openConversation, type PartyProfile } from '@/hooks/useWork';

const db = supabase as any;

export const profilePath = (p?: PartyProfile | null, id?: string) =>
  p?.user_type === 'organization' ? `/organization/${p.id}` : p?.user_type === 'agent' ? `/agent/${p.id}` : `/talent/${p?.id ?? id}`;

export const WorkStatusBadge: React.FC<{ status?: string | null }> = ({ status }) => {
  const { status: label } = useWorkT();
  const tone = status === 'accepted' ? 'border-primary/40 bg-primary/10 text-primary' : status === 'rejected' || status === 'declined' ? 'border-destructive/40 text-destructive' : '';
  return <Badge variant="outline" className={tone}>{label(status)}</Badge>;
};

export const MessageButton: React.FC<{ userId: string }> = ({ userId }) => {
  const { tw } = useWorkT();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const open = async () => {
    setBusy(true);
    try { navigate('/messages', { state: { conversationId: await openConversation(userId) } }); }
    catch (error: any) { toast({ title: tw('saveError'), description: error?.message, variant: 'destructive' }); }
    finally { setBusy(false); }
  };
  return <Button size="sm" variant="ghost" disabled={busy} onClick={() => void open()} className="gap-1"><MessageCircle className="h-4 w-4" />{tw('message')}</Button>;
};

interface Props { title: string; icon: React.ElementType; rows: any[]; userId: string; parties: Record<string, PartyProfile>; empty: string; emptyDescription?: string; onChanged: () => void; action?: React.ReactNode }

/** Invitations and spontaneous applications between one talent and one employer. Contact details are never shown here. */
const WorkContacts: React.FC<Props> = ({ title, icon: Icon, rows, userId, parties, empty, emptyDescription, onChanged, action }) => {
  const { tw, formatDate } = useWorkT();
  const { toast } = useToast();
  const [acting, setActing] = useState<string | null>(null);

  const respond = async (id: string, status: string) => {
    setActing(id);
    const { error } = await db.rpc('respond_work_contact', { _id: id, _status: status });
    setActing(null);
    if (error) return toast({ title: tw('saveError'), description: error.message, variant: 'destructive' });
    toast({ title: tw('saved') });
    onChanged();
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-3 space-y-0 pb-3">
        <CardTitle className="flex items-center gap-2 text-base"><Icon className="h-4 w-4 text-primary" aria-hidden="true" />{title}<Badge variant="secondary">{rows.length}</Badge></CardTitle>
        {action}
      </CardHeader>
      <CardContent>
        <DataState empty={rows.length === 0} emptyTitle={empty} emptyDescription={emptyDescription} className="py-6">
          <ul className="divide-y divide-border">
            {rows.map((row) => {
              const otherId = row.employer_id === userId ? row.talent_id : row.employer_id;
              const other = parties[otherId];
              const recipient = row.kind === 'invitation' ? row.talent_id === userId : row.employer_id === userId;
              return (
                <li key={row.id} className="space-y-2 py-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="min-w-0">
                      <Link to={profilePath(other, otherId)} className="font-medium text-foreground hover:underline">{other?.name ?? '—'}</Link>
                      <p className="text-xs text-muted-foreground">{[row.job_postings?.title ? tw('forJob', { job: row.job_postings.title }) : '', formatDate(row.created_at)].filter(Boolean).join(' · ')}</p>
                    </div>
                    <WorkStatusBadge status={row.status} />
                  </div>
                  {row.message && <p className="whitespace-pre-line rounded-md bg-muted/60 p-2 text-sm">{row.message}</p>}
                  <div className="flex flex-wrap gap-2">
                    {row.status === 'sent' && recipient && <>
                      <Button size="sm" disabled={acting === row.id} onClick={() => void respond(row.id, 'accepted')}>{tw('accept')}</Button>
                      <Button size="sm" variant="outline" disabled={acting === row.id} onClick={() => void respond(row.id, 'declined')}>{tw('decline')}</Button>
                    </>}
                    {row.status === 'sent' && !recipient && <Button size="sm" variant="outline" disabled={acting === row.id} onClick={() => void respond(row.id, 'withdrawn')}>{tw('withdraw')}</Button>}
                    <MessageButton userId={otherId} />
                  </div>
                </li>
              );
            })}
          </ul>
        </DataState>
      </CardContent>
    </Card>
  );
};

export default WorkContacts;
