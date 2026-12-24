import React, { useEffect, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { KeyRound, Loader2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { usePA } from '@/i18n/profileAdmin';
import { checkNewPassword, mustChangePassword } from '../../supabase/functions/_shared/tempPassword';

/**
 * Covers the whole app while the signed-in account still uses a temporary password set by the administration.
 * The change itself is done by the account-password function, which checks the flag again on the server.
 */
const PasswordChangeGate: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { tp } = usePA();
  const { toast } = useToast();
  const [user, setUser] = useState<User | null>(null);
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_event, session) => setUser(session?.user ?? null));
    void supabase.auth.getUser().then(({ data: s }) => setUser(s.user ?? null));
    return () => data.subscription.unsubscribe();
  }, []);

  if (!mustChangePassword(user)) return <>{children}</>;

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const problem = checkNewPassword(password, confirmation);
    if (problem) { setError(problem); return; }
    setError(null); setBusy(true);
    const { error: callError } = await supabase.functions.invoke('account-password', { body: { password } });
    if (callError) {
      let code = 'server_error';
      try { const parsed = await (callError as any).context?.json?.(); if (parsed?.error) code = parsed.error; } catch { /* keep the generic code */ }
      setBusy(false);
      if (code !== 'not_required') { setError(code); return; }
    }
    setPassword(''); setConfirmation('');
    // A fresh session no longer carries the flag. If the sign-in system closed the session, the holder signs in again.
    const { data: refreshed, error: refreshError } = await supabase.auth.refreshSession();
    setBusy(false);
    if (refreshError || !refreshed.session) {
      await supabase.auth.signOut({ scope: 'local' });
      toast({ title: tp('gate.done'), description: tp('gate.signInAgain') });
      window.location.assign('/auth');
      return;
    }
    setUser(refreshed.session.user);
    toast({ title: tp('gate.done') });
  };

  return (
    <div role="dialog" aria-modal="true" aria-labelledby="password-gate-title" className="fixed inset-0 z-[200] flex items-center justify-center overflow-y-auto bg-background p-4">
      <form onSubmit={submit} noValidate className="w-full max-w-md space-y-4 rounded-lg border bg-card p-6 shadow-lg">
        <div className="space-y-1">
          <h1 id="password-gate-title" className="flex items-center gap-2 text-lg font-semibold"><KeyRound className="h-5 w-5 text-primary" aria-hidden="true" />{tp('gate.title')}</h1>
          <p className="text-sm text-muted-foreground">{tp('gate.desc')}</p>
        </div>
        <div className="space-y-1">
          <Label htmlFor="gate-password">{tp('gate.new')}</Label>
          <Input id="gate-password" type="password" autoComplete="new-password" value={password} aria-invalid={!!error} aria-describedby="gate-hint" onChange={(e) => setPassword(e.target.value)} />
          <p id="gate-hint" className="text-xs text-muted-foreground">{tp('gate.hint')}</p>
        </div>
        <div className="space-y-1">
          <Label htmlFor="gate-confirmation">{tp('gate.confirm')}</Label>
          <Input id="gate-confirmation" type="password" autoComplete="new-password" value={confirmation} aria-invalid={error === 'mismatch'} onChange={(e) => setConfirmation(e.target.value)} />
        </div>
        {error && <p role="alert" className="text-sm text-destructive">{tp(`err.${error}`)}</p>}
        <div className="flex flex-wrap justify-between gap-2">
          <Button type="button" variant="ghost" disabled={busy} onClick={() => void supabase.auth.signOut({ scope: 'local' })}>{tp('gate.signOut')}</Button>
          <Button type="submit" disabled={busy}>{busy && <Loader2 className="me-2 h-4 w-4 animate-spin" />}{tp('gate.save')}</Button>
        </div>
      </form>
    </div>
  );
};

export default PasswordChangeGate;
