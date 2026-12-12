import React from 'react';
import { Link } from 'react-router-dom';
import { Scale } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import DemoBanner from '@/components/yat-coin/DemoBanner';
import { LEGAL_STATUS_DATE, MARKETS } from '@/lib/coinDemo';
import { useCoinT } from '@/i18n/coin';

const list = (items: string[]) => <ul className="list-disc space-y-1.5 ps-5 text-sm">{items.map(i => <li key={i}>{i}</li>)}</ul>;

/** Public page (no account needed): legal status of YAT Coin, countries not open and approvals still required. */
const YatCoinLegal: React.FC = () => {
  const { tc, country, day } = useCoinT();
  const section = (id: string, title: string, body: React.ReactNode, desc?: string) => (
    <Card role="region" aria-labelledby={id}>
      <CardHeader className="pb-2"><CardTitle id={id} className="text-base">{title}</CardTitle>{desc && <CardDescription>{desc}</CardDescription>}</CardHeader>
      <CardContent>{body}</CardContent>
    </Card>
  );
  return (
    <main className="container mx-auto max-w-3xl space-y-4 px-3 py-6 sm:px-4">
      <header className="flex items-start gap-3">
        <Scale className="mt-1 h-7 w-7 shrink-0 text-primary" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <h1 className="text-xl font-bold sm:text-2xl">{tc('lTitle')}</h1>
          <p className="text-sm text-muted-foreground">{tc('lIntro')}</p>
          <p className="mt-1 text-xs text-muted-foreground" data-testid="legal-updated">{tc('lUpdated', { date: day(LEGAL_STATUS_DATE) })}</p>
        </div>
      </header>
      <DemoBanner hideLegalLink />
      {section('legal-status', tc('lStatusTitle'), list(['lS1', 'lS2', 'lS3', 'lS4', 'lS5'].map(k => tc(k))))}
      {section('legal-countries', tc('lCountriesTitle'), (
        <ul className="divide-y text-sm" data-testid="legal-countries">
          {MARKETS.map(code => (
            <li key={code} className="flex items-center justify-between gap-3 py-2"><span>{country(code)}</span><Badge variant="secondary" className="shrink-0 text-end">{tc('marketClosed')}</Badge></li>
          ))}
        </ul>
      ), `${tc('lCountriesDesc')} ${tc('marketsDesc')}`)}
      {section('legal-approvals', tc('validTitle'), (
        <ul className="space-y-2 text-sm" data-testid="legal-approvals">
          {['v1', 'v2', 'v3', 'v4', 'v5', 'v6'].map(k => (
            <li key={k} className="flex items-start justify-between gap-3"><span>{tc(k)}</span><Badge variant="outline" className="shrink-0">{tc('toObtain')}</Badge></li>
          ))}
        </ul>
      ))}
      {section('legal-partners', tc('partnersTitle'), list(['p1', 'p2', 'p3', 'p4', 'p5'].map(k => tc(k))))}
      {section('legal-risks', tc('risksTitle'), list(['risk1', 'risk2', 'risk3', 'risk4'].map(k => tc(k))))}
      {section('legal-means', tc('lMeansTitle'), list(['lM1', 'lM2', 'lM3'].map(k => tc(k))))}
      <p className="text-xs text-muted-foreground">{tc('lNote')}</p>
      <Button asChild variant="outline" size="sm"><Link to="/yat-coin">{tc('lOpenDemo')}</Link></Button>
    </main>
  );
};

export default YatCoinLegal;
