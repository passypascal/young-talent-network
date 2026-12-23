import React, { useState } from 'react';
import { Check, Copy, KeyRound } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { usePA } from '@/i18n/profileAdmin';

/** Shows a freshly generated temporary password once. It lives only in this dialog's memory and is gone when it closes. */
const TempPasswordReveal: React.FC<{ password: string | null; name: string; onClose: () => void }> = ({ password, name, onClose }) => {
  const { tp } = usePA();
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    if (!password) return;
    try { await navigator.clipboard.writeText(password); setCopied(true); } catch { setCopied(false); }
  };
  const close = () => { setCopied(false); onClose(); };
  return (
    <Dialog open={!!password} onOpenChange={(o) => !o && close()}>
      <DialogContent className="sm:max-w-md" onInteractOutside={(e) => e.preventDefault()}>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><KeyRound className="h-4 w-4 text-primary" aria-hidden="true" />{tp('access.temporary_password')}</DialogTitle>
          <DialogDescription>{tp('revealDesc', { name })}</DialogDescription>
        </DialogHeader>
        <div className="flex items-center gap-2 rounded-md border bg-muted/40 p-3">
          <code data-testid="temporary-password" dir="ltr" className="flex-1 select-all break-all font-mono text-base tracking-wider">{password}</code>
          <Button type="button" variant="outline" size="sm" className="gap-1" onClick={() => void copy()}>
            {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}{copied ? tp('copied') : tp('copy')}
          </Button>
        </div>
        <DialogFooter><Button onClick={close}>{tp('revealDone')}</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default TempPasswordReveal;
