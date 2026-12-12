import React from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, BadgeCheck, Clock, Shield, XCircle } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import DataState from '@/components/DataState';
import { useDashboardT } from '@/i18n/dashboard';
import { useVerification } from '@/hooks/useTalentDashboard';
import { validatedBadges, verificationState, type VerificationState } from '@/lib/verificationStatus';

const STATE_UI: Record<VerificationState, { icon: React.ElementType; title: string; desc: string; tone: string }> = {
  none: { icon: Shield, title: 'vNone', desc: 'vNoneDesc', tone: 'text-muted-foreground' },
  pending: { icon: Clock, title: 'vPending', desc: 'vPendingDesc', tone: 'text-primary' },
  info_requested: { icon: AlertCircle, title: 'vInfo', desc: 'vInfoDesc', tone: 'text-primary' },
  rejected: { icon: XCircle, title: 'vRejected', desc: 'vRejectedDesc', tone: 'text-destructive' },
  approved: { icon: BadgeCheck, title: 'vApproved', desc: 'vApprovedDesc', tone: 'text-primary' },
};

/** Where the member follows their verification: current state, badges granted, requests sent. */
const VerificationSection: React.FC<{ userId: string }> = ({ userId }) => {
  const { td, formatDate, status } = useDashboardT();
  const q = useVerification(userId);
  const requests = q.data?.requests ?? [];
  const badges = validatedBadges(q.data?.badges);
  const ui = STATE_UI[verificationState(requests, q.data?.badges)];
  const Icon = ui.icon;

  return (
    <DataState loading={q.isLoading} error={q.isError ? 'error' : null} onRetry={() => q.refetch()}>
      <div className="space-y-4">
        <Card>
          <CardHeader className="pb-3"><CardTitle className="text-base">{td('verifTitle')}</CardTitle></CardHeader>
          <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <Icon className={`mt-0.5 h-6 w-6 shrink-0 ${ui.tone}`} aria-hidden="true" />
              <div>
                <p className="font-medium text-foreground" data-testid="verification-state">{td(ui.title)}</p>
                <p className="text-sm text-muted-foreground">{td(ui.desc)}</p>
              </div>
            </div>
            <Button asChild><Link to="/verification">{requests.length ? td('openRequests') : td('requestVerif')}</Link></Button>
          </CardContent>
        </Card>

        {badges.length > 0 && (
          <Card>
            <CardHeader className="pb-3"><CardTitle className="text-base">{td('myBadges')}</CardTitle></CardHeader>
            <CardContent className="flex flex-wrap gap-2">
              {badges.map((b) => (
                <Badge key={b.id} className="gap-1"><BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />{td(`b.${b.badge_type}`)} · {formatDate(b.created_at)}</Badge>
              ))}
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader className="pb-3"><CardTitle className="text-base">{td('myRequests')}</CardTitle></CardHeader>
          <CardContent>
            <DataState empty={requests.length === 0} emptyTitle={td('noRequests')} className="py-6">
              <ul className="divide-y divide-border">
                {requests.map((r) => (
                  <li key={r.id} className="py-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-medium text-foreground">{td(`b.${r.badge_type}`)}</p>
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-muted-foreground">{formatDate(r.created_at)}</span>
                        <Badge variant="outline">{status(r.status)}</Badge>
                      </div>
                    </div>
                    {r.admin_notes && <p className="mt-1 text-xs text-muted-foreground">{td('teamNote')} : {r.admin_notes}</p>}
                  </li>
                ))}
              </ul>
            </DataState>
          </CardContent>
        </Card>
      </div>
    </DataState>
  );
};

export default VerificationSection;
