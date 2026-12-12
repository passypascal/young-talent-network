import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, AlertTriangle } from 'lucide-react';
import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import DemoBanner from '@/components/yat-coin/DemoBanner';
import TradeDialog, { type TradeMode } from '@/components/yat-coin/TradeDialog';
import CoinPdfButton, { PdfBlock, PdfList, PdfTable } from '@/components/yat-coin/CoinPdf';
import { changePct, distribution, findCoin, issuanceLeft, quote } from '@/lib/coinDemo';
import { useCoinDemo } from '@/hooks/useCoinDemo';
import { useCoinT } from '@/i18n/coin';
import { cn } from '@/lib/utils';

/** One fictional Talent Coin: price, supply, risks, funded projects, reports and simulated orders. */
const YatCoinDetail: React.FC = () => {
  const { symbol } = useParams();
  const { tc, yat, num, pct, coinName, country, language } = useCoinT();
  const { wallet, run } = useCoinDemo();
  const [mode, setMode] = useState<TradeMode | null>(null);
  const [notice, setNotice] = useState<Record<string, string>>({});
  const coin = findCoin(symbol?.toUpperCase());
  const backLink = <Button asChild variant="ghost" size="sm" className="px-2"><Link to="/yat-coin"><ArrowLeft className="me-1 h-4 w-4" aria-hidden="true" />{tc('back')}</Link></Button>;

  if (!coin) return (
    <main className="container mx-auto max-w-3xl space-y-4 px-3 py-10 text-center">
      <h1 className="text-xl font-bold">{tc('notFound')}</h1>
      {backLink}
    </main>
  );

  const held = wallet.holdings[coin.symbol] ?? 0;
  const change = changePct(coin);
  const left = issuanceLeft(coin, wallet);
  const stat = (label: string, value: string, note?: string) => (
    <div className="rounded-lg border p-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="font-semibold">{value}</p>
      {note && <p className="text-xs text-muted-foreground">{note}</p>}
    </div>
  );
  const claim = (period: string) => {
    const q = run({ type: 'distribution', symbol: coin.symbol, period });
    setNotice(p => ({ ...p, [period]: q.ok ? tc('done') : tc(`r.${q.reason}`) }));
  };

  const pdf = () => (
    <>
      <PdfBlock title={`${coinName(coin)} (${coin.symbol})`}>
        <PdfTable rows={[
          [tc('colType'), `${tc(`kind.${coin.kind}`)} · ${tc(`dom.${coin.domain}`)} · ${country(coin.country)}`],
          [tc('price'), `${yat(coin.price)} (${tc('fictional')})`],
          [tc('supply'), `${num(coin.circulating)} · ${tc('ofTotal', { total: num(coin.totalSupply) })}`],
          [tc('holderRights'), `${num(coin.holderSharePct)} %`],
          [tc('held'), `${num(held)} ${coin.symbol}`],
        ]} />
      </PdfBlock>
      {coin.reports.map(r => {
        const d = distribution(r, coin, held);
        return (
          <PdfBlock key={r.period} title={`${tc('period')} ${r.period}`}>
            <PdfTable rows={[
              [tc('colStatus'), tc(r.verified ? 'verified' : 'unverified')],
              [tc('revenue'), yat(r.revenue)], [tc('costs'), yat(r.costs)], [tc('net'), yat(d.net)],
              ...(r.verified ? [[`${tc('pool')} (${num(coin.holderSharePct)} %)`, yat(d.pool)], [tc('perCoin'), `${num(d.perCoin, 5)} ${tc('unit')}`], [`${tc('yourShare')} (${num(held)} ${coin.symbol})`, yat(d.yours)]]
                : [[tc('pool'), tc('unverifiedNote')]]),
            ]} />
          </PdfBlock>
        );
      })}
      <PdfBlock title={tc('methodTitle')}><PdfList items={['method1', 'method2', 'method3'].map(k => tc(k))} /></PdfBlock>
      <PdfBlock title={tc('risksTitle')}><PdfList items={['risk1', 'risk2', 'risk3', 'risk4'].map(k => tc(k))} /></PdfBlock>
    </>
  );

  return (
    <main className="container mx-auto max-w-5xl space-y-4 px-3 py-6 sm:px-4">
      {backLink}
      <DemoBanner />
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-xl font-bold sm:text-2xl">{coinName(coin)} <span className="text-muted-foreground">({coin.symbol})</span></h1>
          <p className="text-sm text-muted-foreground">{tc(`kind.${coin.kind}`)} · {tc(`dom.${coin.domain}`)} · {country(coin.country)}</p>
        </div>
        <Badge variant="outline">{tc('fictional')}</Badge>
      </header>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        {stat(tc('price'), yat(coin.price))}
        <div className="rounded-lg border p-3">
          <p className="text-xs text-muted-foreground">{tc('change')}</p>
          <p className={cn('font-semibold', change < 0 ? 'text-destructive' : 'text-emerald-600')} data-testid="coin-change">{pct(change)}</p>
        </div>
        {stat(tc('supply'), num(coin.circulating), tc('ofTotal', { total: num(coin.totalSupply) }))}
        {stat(tc('volume'), yat(coin.volume30d))}
        {stat(tc('issuanceLeft'), num(left))}
        {stat(tc('holderRights'), `${num(coin.holderSharePct)} %`)}
      </div>

      <Card>
        <CardHeader className="pb-2"><CardTitle className="text-base">{tc('chartTitle')}</CardTitle></CardHeader>
        <CardContent>
          <div className="h-48 w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={coin.history.map((p, i) => ({ i: i + 1, p }))} margin={{ top: 5, right: 8, left: 0, bottom: 0 }}>
                <XAxis dataKey="i" tickLine={false} fontSize={11} />
                <YAxis domain={['auto', 'auto']} tickLine={false} fontSize={11} width={40} />
                <Tooltip formatter={(v: number) => yat(v)} labelFormatter={() => tc('fictional')} />
                <Line type="monotone" dataKey="p" stroke="hsl(var(--primary))" strokeWidth={2} dot={false} isAnimationActive={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="space-y-3 p-4">
          <p className="text-sm text-muted-foreground">{tc('issuanceNote')}</p>
          {!coin.liquid && <p className="flex items-center gap-2 text-sm text-destructive"><AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />{tc('noMarket')}</p>}
          <div className="flex flex-wrap gap-2">
            <Button size="sm" disabled={left <= 0} onClick={() => setMode('issuance')}>{tc('simIssuance')}</Button>
            <Button size="sm" variant="outline" onClick={() => setMode('buy')}>{tc('simBuy')}</Button>
            <Button size="sm" variant="outline" onClick={() => setMode('sell')}>{tc('simSell')}</Button>
            <Button size="sm" variant="outline" onClick={() => setMode('swap')}>{tc('simSwap')}</Button>
          </div>
          <p className="text-xs text-muted-foreground" data-testid="coin-held">{tc('held')} : {num(held)} {coin.symbol}</p>
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="border-destructive/40">
          <CardHeader className="pb-2"><CardTitle className="text-base">{tc('risksTitle')}</CardTitle></CardHeader>
          <CardContent><ul className="list-disc space-y-1 ps-5 text-sm">{['risk1', 'risk2', 'risk3', 'risk4'].map(k => <li key={k}>{tc(k)}</li>)}</ul></CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-base">{tc('audienceTitle')}</CardTitle><CardDescription>{tc('audienceNote')}</CardDescription></CardHeader>
          <CardContent className="grid grid-cols-3 gap-2 text-sm">
            {stat(tc('followers'), num(coin.audience.followers))}
            {stat(tc('views'), num(coin.audience.views))}
            {stat(tc('activity'), `${coin.audience.activity}/100`)}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="pb-2"><CardTitle className="text-base">{tc('projectsTitle')}</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          {coin.projects.map(p => (
            <div key={p.id} className="space-y-1 text-sm">
              <div className="flex justify-between gap-2"><span className="font-medium">{tc(`pr.${p.id}`)}</span><span className="text-muted-foreground">{tc('raised', { raised: yat(p.raised), target: yat(p.target) })}</span></div>
              <Progress value={Math.min(100, (p.raised / p.target) * 100)} aria-label={tc(`pr.${p.id}`)} />
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="text-base">{tc('reportsTitle')}</CardTitle>
            {coin.reports.length > 0 && <CoinPdfButton title={tc('pdfReportsTitle', { name: `${coinName(coin)} (${coin.symbol})` })} filename={`yat-coin-demo-reports-${coin.symbol}.pdf`} signature={`${language}:${coin.symbol}:${held}`} render={pdf} />}
          </div>
          <CardDescription>{tc('method2')}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {coin.reports.length === 0 && <p className="text-sm text-muted-foreground">{tc('noReports')}</p>}
          {coin.reports.map(r => {
            const d = distribution(r, coin, held);
            const canClaim = quote({ type: 'distribution', symbol: coin.symbol, period: r.period }, wallet).ok;
            const row = (label: string, value: string) => <div className="flex justify-between gap-2"><dt className="text-muted-foreground">{label}</dt><dd>{value}</dd></div>;
            return (
              <div key={r.period} className="space-y-2 rounded-lg border p-3 text-sm" data-testid={`report-${r.period}`}>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium">{r.period}</span>
                  <Badge variant={r.verified ? 'secondary' : 'destructive'}>{tc(r.verified ? 'verified' : 'unverified')}</Badge>
                </div>
                <dl className="space-y-1">
                  {row(tc('revenue'), yat(r.revenue))}
                  {row(tc('costs'), yat(r.costs))}
                  {row(tc('net'), yat(d.net))}
                  {r.verified && row(`${tc('pool')} (${num(coin.holderSharePct)} %)`, yat(d.pool))}
                  {r.verified && row(tc('perCoin'), `${num(d.perCoin, 5)} ${tc('unit')}`)}
                  {r.verified && row(`${tc('yourShare')} (${num(held)} ${coin.symbol})`, yat(d.yours))}
                </dl>
                {!r.verified && <p className="text-xs text-destructive">{tc('unverifiedNote')}</p>}
                {r.verified && <Button size="sm" variant="outline" disabled={!canClaim} onClick={() => claim(r.period)}>{tc('simDistribution')}</Button>}
                {notice[r.period] && <p role="status" className="text-xs text-muted-foreground">{notice[r.period]}</p>}
              </div>
            );
          })}
        </CardContent>
      </Card>

      <TradeDialog coin={coin} mode={mode} onClose={() => setMode(null)} />
    </main>
  );
};

export default YatCoinDetail;
