import React from 'react';
import { Clock, ShieldCheck, ShieldQuestion, ShieldX } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { declarationState } from '@/lib/workMatching';
import { useWorkT } from '@/i18n/work';

export interface DeclarationVerification {
  status: string; organization_name: string; reason?: string | null; decided_role?: string | null;
  decided_at?: string | null; created_at?: string | null; updated_at?: string | null; contested_at?: string | null;
}

/** Status of one CV declaration. Only an approved confirmation is shown as verified. */
const DeclarationBadge: React.FC<{ verification?: DeclarationVerification | null; details?: boolean; hideDeclared?: boolean }> = ({ verification, details = false, hideDeclared = false }) => {
  const { tw, formatDate } = useWorkT();
  const state = declarationState(verification);
  if (state === 'declared' && hideDeclared) return null;
  const view = {
    declared: { icon: ShieldQuestion, label: tw('vNone'), className: 'border-border text-muted-foreground' },
    pending: { icon: Clock, label: tw('vPending'), className: 'border-border bg-muted text-foreground' },
    approved: { icon: ShieldCheck, label: tw('vApproved'), className: 'border-primary/40 bg-primary/10 text-primary' },
    rejected: { icon: ShieldX, label: tw('vRejected'), className: 'border-destructive/40 bg-destructive/10 text-destructive' },
  }[state];
  const Icon = view.icon;
  let detail = '';
  if (verification && state === 'approved') {
    detail = verification.decided_role === 'yat_team'
      ? tw('vByTeam', { date: formatDate(verification.decided_at) })
      : tw('vBy', { org: verification.organization_name, date: formatDate(verification.decided_at) });
  } else if (verification && state === 'pending') {
    detail = verification.contested_at
      ? tw('vContested', { date: formatDate(verification.contested_at) })
      : tw('vAsked', { org: verification.organization_name, date: formatDate(verification.updated_at || verification.created_at) });
  } else if (verification && state === 'rejected') {
    detail = [
      verification.decided_role === 'yat_team' ? tw('vRefusedTeam', { date: formatDate(verification.decided_at) }) : tw('vRefusedBy', { org: verification.organization_name, date: formatDate(verification.decided_at) }),
      verification.reason ? tw('vReason', { reason: verification.reason }) : '',
    ].filter(Boolean).join(' ');
  }
  return (
    <span className="inline-flex flex-wrap items-center gap-x-2 gap-y-1">
      <Badge variant="outline" className={`gap-1 ${view.className}`}><Icon className="h-3 w-3" aria-hidden="true" />{view.label}</Badge>
      {details && detail && <span className="text-xs text-muted-foreground">{detail}</span>}
    </span>
  );
};

export default DeclarationBadge;
