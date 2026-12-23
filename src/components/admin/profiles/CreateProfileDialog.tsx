import React, { useState } from 'react';
import { z } from 'zod';
import { Eye, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { usePA } from '@/i18n/profileAdmin';
import { callAccounts } from './shared';
import TempPasswordReveal from './TempPasswordReveal';

const schema = z.object({ name: z.string().trim().min(2, 'errNameShort').max(100, 'errTooLong'), email: z.string().trim().toLowerCase().email('errEmail').max(255, 'errTooLong') });

/** Creates a Talent, Organization or Agent account, by e-mail invitation or with a temporary password shown once. No role is granted. */
const CreateProfileDialog: React.FC<{ open: boolean; onClose: () => void; onCreated: (userId: string) => void }> = ({ open, onClose, onCreated }) => {
  const { tp } = usePA();
  const { toast } = useToast();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [userType, setUserType] = useState('talent');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [preview, setPreview] = useState<{ name: string; email: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [delivery, setDelivery] = useState<'invite' | 'temporary_password'>('invite');
  const [made, setMade] = useState<{ userId: string; name: string; password: string } | null>(null);
  const close = () => { if (busy) return; setName(''); setEmail(''); setUserType('talent'); setDelivery('invite'); setErrors({}); setPreview(null); onClose(); };

  const toPreview = (event: React.FormEvent) => {
    event.preventDefault();
    const parsed = schema.safeParse({ name, email });
    if (!parsed.success) { setErrors(Object.fromEntries(parsed.error.issues.map((i) => [String(i.path[0]), i.message]))); return; }
    setErrors({}); setPreview(parsed.data as { name: string; email: string });
  };
  const create = async () => {
    if (!preview) return;
    setBusy(true);
    const { data, code } = await callAccounts<{ user_id: string; temporary_password?: string }>({ action: 'create', name: preview.name, email: preview.email, user_type: userType, delivery });
    setBusy(false);
    if (!data) { toast({ title: tp('createFailed'), description: tp(`err.${code}`), variant: 'destructive' }); setPreview(null); return; }
    const createdName = preview.name;
    setName(''); setEmail(''); setPreview(null); setDelivery('invite');
    if (data.temporary_password) {
      // The password is shown once; the member's page opens when the dialog is closed.
      toast({ title: tp('created'), description: tp('createdTempDesc') });
      setMade({ userId: data.user_id, name: createdName, password: data.temporary_password });
      return;
    }
    toast({ title: tp('created'), description: tp('createdDesc') });
    onClose(); onCreated(data.user_id);
  };

  const finish = () => { const id = made?.userId; setMade(null); onClose(); if (id) onCreated(id); };

  return (
    <>
    <TempPasswordReveal password={made?.password ?? null} name={made?.name ?? ''} onClose={finish} />
    <Dialog open={open && !made} onOpenChange={(o) => !o && close()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader><DialogTitle>{preview ? tp('previewTitle') : tp('createProfile')}</DialogTitle><DialogDescription>{preview ? tp(delivery === 'invite' ? 'createPreviewDesc' : 'createPreviewTemp', { email: preview.email }) : tp('createDesc')}</DialogDescription></DialogHeader>
        {preview ? (
          <>
            <dl className="divide-y rounded-md border text-sm">
              <div className="flex justify-between gap-3 p-2"><dt className="font-medium">{tp('f.name')}</dt><dd>{preview.name}</dd></div>
              <div className="flex justify-between gap-3 p-2"><dt className="font-medium">{tp('email')}</dt><dd className="break-all">{preview.email}</dd></div>
              <div className="flex justify-between gap-3 p-2"><dt className="font-medium">{tp('accountType')}</dt><dd>{tp(`type.${userType}`)}</dd></div>
              <div className="flex justify-between gap-3 p-2"><dt className="font-medium">{tp('access')}</dt><dd>{tp(`access.${delivery}`)}</dd></div>
              <div className="flex justify-between gap-3 p-2"><dt className="font-medium">{tp('roles')}</dt><dd>{tp('noRole')}</dd></div>
            </dl>
            <DialogFooter>
              <Button variant="outline" disabled={busy} onClick={() => setPreview(null)}>{tp('backToEdit')}</Button>
              <Button disabled={busy} onClick={() => void create()}>{busy && <Loader2 className="me-2 h-4 w-4 animate-spin" />}{delivery === 'invite' ? tp('sendInvite') : tp('createAccountNow')}</Button>
            </DialogFooter>
          </>
        ) : (
          <form onSubmit={toPreview} noValidate className="space-y-3">
            <div className="space-y-1"><Label htmlFor="pa-new-name">{tp('f.name')} *</Label><Input id="pa-new-name" value={name} aria-invalid={!!errors.name} onChange={(e) => setName(e.target.value)} />{errors.name && <p role="alert" className="text-xs text-destructive">{tp(errors.name)}</p>}</div>
            <div className="space-y-1"><Label htmlFor="pa-new-email">{tp('email')} *</Label><Input id="pa-new-email" type="email" autoComplete="off" value={email} aria-invalid={!!errors.email} onChange={(e) => setEmail(e.target.value)} />{errors.email && <p role="alert" className="text-xs text-destructive">{tp(errors.email)}</p>}</div>
            <div className="space-y-1">
              <Label htmlFor="pa-new-type">{tp('accountType')}</Label>
              <Select value={userType} onValueChange={setUserType}>
                <SelectTrigger id="pa-new-type"><SelectValue /></SelectTrigger>
                <SelectContent>{['talent', 'organization', 'agent'].map((v) => <SelectItem key={v} value={v}>{tp(`type.${v}`)}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label htmlFor="pa-new-access">{tp('access')}</Label>
              <Select value={delivery} onValueChange={(v) => setDelivery(v as 'invite' | 'temporary_password')}>
                <SelectTrigger id="pa-new-access"><SelectValue /></SelectTrigger>
                <SelectContent>{['invite', 'temporary_password'].map((v) => <SelectItem key={v} value={v}>{tp(`access.${v}`)}</SelectItem>)}</SelectContent>
              </Select>
              <p role="note" className="text-xs text-muted-foreground">{tp(delivery === 'invite' ? 'accessInviteHint' : 'accessTempHint')}</p>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={close}>{tp('cancel')}</Button>
              <Button type="submit" className="gap-1"><Eye className="h-4 w-4" />{tp('preview')}</Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
    </>
  );
};

export default CreateProfileDialog;
