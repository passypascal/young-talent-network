import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { KeyRound, Loader2, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import DataState from '@/components/DataState';
import { useToast } from '@/hooks/use-toast';
import { usePA } from '@/i18n/profileAdmin';
import { callAccounts } from './shared';
import TempPasswordReveal from './TempPasswordReveal';

interface AccountInfo { email: string | null; can_receive_email: boolean; providers: string[]; email_confirmed: boolean; invited_at: string | null; created_at: string; last_sign_in_at: string | null; roles: string[]; must_change_password: boolean; can_set_temporary_password: boolean }

/** Account status and password actions: a reset link sent to the holder, or a temporary password shown once to the super administrator. An existing password is never readable. */
const AccountCard: React.FC<{ userId: string; name: string; onManageRoles: () => void }> = ({ userId, name, onManageRoles }) => {
  const { tp, formatDateTime } = usePA();
  const { toast } = useToast();
  const [confirming, setConfirming] = useState(false);
  const [sending, setSending] = useState(false);
  const [confirmingTemp, setConfirmingTemp] = useState(false);
  const [settingTemp, setSettingTemp] = useState(false);
  const [revealed, setRevealed] = useState<string | null>(null);
  const info = useQuery({
    queryKey: ['admin-account', userId],
    queryFn: async () => { const { data, code } = await callAccounts<AccountInfo>({ action: 'info', user_id: userId }); if (!data) throw new Error(code); return data; },
    retry: false,
  });
  const sendReset = async () => {
    setSending(true);
    const { data, code } = await callAccounts({ action: 'reset_password', user_id: userId });
    setSending(false); setConfirming(false);
    if (!data) { toast({ title: tp('resetFailed'), description: tp(`err.${code}`), variant: 'destructive' }); return; }
    toast({ title: tp('resetSent'), description: tp('resetSentDesc') });
  };
  const setTemporary = async () => {
    setSettingTemp(true);
    const { data, code } = await callAccounts<{ temporary_password: string }>({ action: 'set_temporary_password', user_id: userId });
    setSettingTemp(false); setConfirmingTemp(false);
    if (!data?.temporary_password) { toast({ title: tp('setTempFailed'), description: tp(`err.${code}`), variant: 'destructive' }); return; }
    setRevealed(data.temporary_password);
    void info.refetch();
  };
  const row = (label: string, value: React.ReactNode) => (<div className="flex flex-wrap justify-between gap-2 border-b py-2 text-sm last:border-0"><dt className="text-muted-foreground">{label}</dt><dd className="font-medium">{value}</dd></div>);
  const a = info.data;

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader><CardTitle className="text-base">{tp('account')}</CardTitle><CardDescription>{tp('accountDesc')}</CardDescription></CardHeader>
        <CardContent>
          <DataState loading={info.isLoading} error={info.isError ? tp(`err.${(info.error as Error)?.message}`) : null} onRetry={() => void info.refetch()}>
            {a && (
              <dl>
                {row(tp('email'), a.email ?? tp('emptyValue'))}
                {row(tp('signInMethods'), a.providers.length ? a.providers.join(', ') : tp('emptyValue'))}
                {row(tp('emailConfirmed'), a.email_confirmed ? tp('yes') : tp('no'))}
                {row(tp('createdAt'), formatDateTime(a.created_at))}
                {row(tp('lastSignIn'), a.last_sign_in_at ? formatDateTime(a.last_sign_in_at) : tp('never'))}
                {a.must_change_password && <div className="pt-2"><Badge variant="secondary">{tp('mustChange')}</Badge></div>}
              </dl>
            )}
          </DataState>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="flex items-center gap-2 text-base"><KeyRound className="h-4 w-4 text-primary" aria-hidden="true" />{tp('password')}</CardTitle><CardDescription>{tp('passwordDesc')}</CardDescription></CardHeader>
        <CardContent className="space-y-2">
          <div className="flex flex-wrap gap-2">
            <Button disabled={!a || !a.can_receive_email || sending} onClick={() => setConfirming(true)}>{sending && <Loader2 className="me-2 h-4 w-4 animate-spin" />}{tp('sendReset')}</Button>
            <Button variant="outline" disabled={!a || !a.can_set_temporary_password || settingTemp} onClick={() => setConfirmingTemp(true)}>{settingTemp && <Loader2 className="me-2 h-4 w-4 animate-spin" />}{tp('setTemp')}</Button>
          </div>
          {a && !a.can_receive_email && <p role="note" className="text-sm text-muted-foreground">{tp('err.no_deliverable_email')}</p>}
          {a && !a.can_set_temporary_password && <p role="note" className="text-sm text-muted-foreground">{tp('tempUnavailable')}</p>}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="flex items-center gap-2 text-base"><ShieldCheck className="h-4 w-4 text-primary" aria-hidden="true" />{tp('roles')}</CardTitle><CardDescription>{tp('rolesDesc')}</CardDescription></CardHeader>
        <CardContent className="flex flex-wrap items-center gap-2">
          {a && (a.roles.length ? a.roles.map((r) => <Badge key={r} variant="secondary">{r}</Badge>) : <span className="text-sm text-muted-foreground">{tp('noRole')}</span>)}
          <Button variant="outline" size="sm" className="ms-auto" onClick={onManageRoles}>{tp('manageRoles')}</Button>
        </CardContent>
      </Card>

      <AlertDialog open={confirming} onOpenChange={(o) => !sending && setConfirming(o)}>
        <AlertDialogContent>
          <AlertDialogHeader><AlertDialogTitle>{tp('resetConfirmTitle')}</AlertDialogTitle><AlertDialogDescription>{tp('resetConfirmDesc', { name })}</AlertDialogDescription></AlertDialogHeader>
          <AlertDialogFooter><AlertDialogCancel disabled={sending}>{tp('cancel')}</AlertDialogCancel><AlertDialogAction disabled={sending} onClick={(e) => { e.preventDefault(); void sendReset(); }}>{tp('sendReset')}</AlertDialogAction></AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={confirmingTemp} onOpenChange={(o) => !settingTemp && setConfirmingTemp(o)}>
        <AlertDialogContent>
          <AlertDialogHeader><AlertDialogTitle>{tp('setTempConfirmTitle')}</AlertDialogTitle><AlertDialogDescription>{tp('setTempConfirmDesc', { name })}</AlertDialogDescription></AlertDialogHeader>
          <AlertDialogFooter><AlertDialogCancel disabled={settingTemp}>{tp('cancel')}</AlertDialogCancel><AlertDialogAction disabled={settingTemp} onClick={(e) => { e.preventDefault(); void setTemporary(); }}>{tp('setTemp')}</AlertDialogAction></AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <TempPasswordReveal password={revealed} name={name} onClose={() => setRevealed(null)} />
    </div>
  );
};

export default AccountCard;
