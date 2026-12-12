import React from 'react';
import { Link } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { FEES, MARKETS } from '@/lib/coinDemo';
import { useCoinT } from '@/i18n/coin';

const list = (items: string[]) => <ul className="list-disc space-y-1 ps-5 text-sm">{items.map(i => <li key={i}>{i}</li>)}</ul>;

/** Fees, risks, distribution method and what blocks real transactions in each market. */
const CoinRules: React.FC = () => {
  const { tc, country } = useCoinT();
  const section = (title: string, body: React.ReactNode, desc?: string) => (
    <Card>
      <CardHeader className="pb-2"><CardTitle className="text-base">{title}</CardTitle>{desc && <CardDescription>{desc}</CardDescription>}</CardHeader>
      <CardContent>{body}</CardContent>
    </Card>
  );
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      {section(tc('feesTitle'), list([tc('feeIssuance', { pct: String(FEES.issuancePct) }), tc('feeTrade', { pct: String(FEES.tradePct) }), tc('feeSwap', { pct: String(FEES.tradePct) })]), tc('feesNote'))}
      {section(tc('risksTitle'), list([tc('risk1'), tc('risk2'), tc('risk3'), tc('risk4')]))}
      {section(tc('methodTitle'), list([tc('method1'), tc('method2'), tc('method3')]))}
      {section(tc('partnersTitle'), list([tc('p1'), tc('p2'), tc('p3'), tc('p4'), tc('p5')]))}
      {section(tc('validTitle'), (
        <ul className="space-y-2 text-sm">
          {['v1', 'v2', 'v3', 'v4', 'v5', 'v6'].map(k => (
            <li key={k} className="flex items-start justify-between gap-3"><span>{tc(k)}</span><Badge variant="outline" className="shrink-0">{tc('toObtain')}</Badge></li>
          ))}
        </ul>
      ))}
      {section(tc('marketsTitle'), (
        <ul className="divide-y text-sm" data-testid="coin-markets">
          {MARKETS.map(code => (
            <li key={code} className="flex items-center justify-between gap-3 py-2"><span>{country(code)}</span><Badge variant="secondary" className="shrink-0 text-end">{tc('marketClosed')}</Badge></li>
          ))}
        </ul>
      ), tc('marketsDesc'))}
      <p className="text-sm lg:col-span-2"><Link to="/yat-coin/legal" className="font-medium text-primary underline underline-offset-2">{tc('lTitle')}</Link></p>
    </div>
  );
};

export default CoinRules;
