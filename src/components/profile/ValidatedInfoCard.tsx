import React from 'react';
import { Link } from 'react-router-dom';
import { BadgeCheck, Clock, ShieldCheck } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import DataState from '@/components/DataState';
import { useDashboardT } from '@/i18n/dashboard';
import { useVerification } from '@/hooks/useTalentDashboard';
import { hasPendingRequest, validatedBadges } from '@/lib/verificationStatus';

/** Shows only what the team has confirmed; a request still under review is never shown as validated. */
const ValidatedInfoCard: React.FC<{ userId: string }> = ({ userId }) => {
  const { td, formatDate } = useDashboardT();
  const q = useVerification(userId);
  const badges = validatedBadges(q.data?.badges);
  const pending = hasPendingRequest(q.data?.requests);
  const trackButton = <Button asChild variant="outline" size="sm"><Link to="/talent-dashboard?tab=verification">{td('trackVerif')}</Link></Button>;

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-3 space-y-0 pb-3">
        <div>
          <CardTitle className="flex items-center gap-2 text-sm font-medium"><ShieldCheck className="h-4 w-4 text-primary" aria-hidden="true" />{td('validated')}</CardTitle>
          <CardDescription className="mt-1">{td('validatedDesc')}</CardDescription>
        </div>
        {badges.length > 0 && trackButton}
      </CardHeader>
      <CardContent className="space-y-3">
        <DataState loading={q.isLoading} error={q.isError ? 'error' : null} onRetry={() => q.refetch()} empty={badges.length === 0}
          emptyTitle={td('noValidated')} emptyDescription={pending ? td('pendingNote') : td('noValidatedDesc')} action={trackButton} className="py-6">
          <ul className="grid gap-2 sm:grid-cols-2">
            {badges.map((b) => (
              <li key={b.id} className="flex items-center gap-3 rounded-lg border border-border p-3">
                <BadgeCheck className="h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-foreground">{td(`b.${b.badge_type}`)}</p>
                  <p className="text-xs text-muted-foreground">{td('verifiedOn', { date: formatDate(b.created_at) })}</p>
                </div>
              </li>
            ))}
          </ul>
          {pending && <p className="flex items-center gap-2 text-xs text-muted-foreground"><Clock className="h-3.5 w-3.5" aria-hidden="true" />{td('pendingNote')}</p>}
        </DataState>
      </CardContent>
    </Card>
  );
};

export default ValidatedInfoCard;
