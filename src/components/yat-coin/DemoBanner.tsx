import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useCoinT } from '@/i18n/coin';

/** Shown on every YAT Coin screen: the prototype holds fictional data and cannot transact. */
const DemoBanner: React.FC<{ hideLegalLink?: boolean }> = ({ hideLegalLink }) => {
  const { tc } = useCoinT();
  return (
    <div role="note" data-testid="coin-demo-banner" className="flex gap-3 rounded-lg border-2 border-dashed border-destructive/50 bg-destructive/5 p-3 sm:p-4">
      <ShieldAlert className="h-5 w-5 shrink-0 text-destructive" aria-hidden="true" />
      <div className="min-w-0">
        <p className="font-semibold text-destructive">{tc('demoBanner')}</p>
        <p className="text-sm text-muted-foreground">{tc('demoBannerDesc')}</p>
        {!hideLegalLink && <Link to="/yat-coin/legal" className="text-sm font-medium text-primary underline underline-offset-2">{tc('legalLink')}</Link>}
      </div>
    </div>
  );
};

export default DemoBanner;
