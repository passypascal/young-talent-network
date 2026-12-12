import React from 'react';
import { Link } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { MY_COIN, findCoin, issuanceLeft, walletSummary } from '@/lib/coinDemo';
import { useCoinDemo } from '@/hooks/useCoinDemo';
import { useCoinT } from '@/i18n/coin';

/** Simulated wallet: issued coins, coins held in others, promotion spending and distributions shown apart. */
const CoinWallet: React.FC = () => {
  const { tc, yat, num, coinName, date } = useCoinT();
  const { wallet, reset } = useCoinDemo();
  const s = walletSummary(wallet);
  const mine = findCoin(MY_COIN)!;
  const sold = mine.circulating + (wallet.issued[mine.symbol] ?? 0);
  const stat = (label: string, value: string, id: string, note?: string) => (
    <Card><CardContent className="p-4">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="text-xl font-bold" data-testid={id}>{value}</p>
      {note && <p className="text-xs text-muted-foreground">{note}</p>}
    </CardContent></Card>
  );
  const label = (m: (typeof wallet.movements)[number]) => {
    if (m.item) return tc(`u.${m.item}`);
    const c = findCoin(m.symbol);
    const base = `${m.qty !== undefined ? `${num(m.qty)} ` : ''}${c ? c.symbol : ''}`;
    return m.to ? `${base} → ${num(m.toQty ?? 0)} ${m.to}` : base;
  };

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {stat(tc('balance'), yat(wallet.yat), 'wallet-balance', tc('balanceNote'))}
        {stat(tc('portfolio'), yat(s.portfolio), 'wallet-portfolio')}
        {stat(tc('promoSpent'), yat(s.promoSpent), 'wallet-promo')}
        {stat(tc('distReceived'), yat(s.distributed), 'wallet-distributed')}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-base">{tc('issuedTitle')}</CardTitle></CardHeader>
          <CardContent className="space-y-2 text-sm">
            <div className="flex items-center justify-between gap-2">
              <Link to={`/yat-coin/${mine.symbol}`} className="font-medium hover:underline">{coinName(mine)} ({mine.symbol})</Link>
              <Badge variant="outline">{tc('fictional')}</Badge>
            </div>
            <dl className="space-y-1">
              <div className="flex justify-between gap-2"><dt className="text-muted-foreground">{tc('issuedCirc')}</dt><dd>{num(sold)} · {tc('ofTotal', { total: num(mine.totalSupply) })}</dd></div>
              <div className="flex justify-between gap-2"><dt className="text-muted-foreground">{tc('issuedRaised')}</dt><dd>{yat(sold * mine.issuePrice)}</dd></div>
              <div className="flex justify-between gap-2"><dt className="text-muted-foreground">{tc('issuanceLeft')}</dt><dd>{num(issuanceLeft(mine, wallet))}</dd></div>
            </dl>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-base">{tc('heldTitle')}</CardTitle></CardHeader>
          <CardContent className="text-sm">
            {s.held.length === 0 ? <p className="text-muted-foreground">{tc('noHeld')}</p> : (
              <ul className="divide-y">
                {s.held.map(h => (
                  <li key={h.coin.symbol} className="flex items-center justify-between gap-2 py-2">
                    <Link to={`/yat-coin/${h.coin.symbol}`} className="min-w-0 truncate font-medium hover:underline">{coinName(h.coin)}</Link>
                    <span className="shrink-0 text-right">{num(h.qty)} {h.coin.symbol}<br /><span className="text-xs text-muted-foreground">{yat(h.value)}</span></span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
      <Card>
        <CardHeader className="flex-row items-center justify-between gap-2 space-y-0 pb-2">
          <CardTitle className="text-base">{tc('movesTitle')}</CardTitle>
          <Button variant="outline" size="sm" onClick={reset}>{tc('reset')}</Button>
        </CardHeader>
        <CardContent className="text-sm">
          {wallet.movements.length === 0 ? <p className="text-muted-foreground">{tc('noMoves')}</p> : (
            <ul className="divide-y" data-testid="wallet-movements">
              {wallet.movements.map(m => (
                <li key={m.id} className="flex items-center justify-between gap-2 py-2">
                  <span className="min-w-0"><span className="font-medium">{tc(`m.${m.type}`)}</span> <span className="text-muted-foreground">{label(m)}</span><br /><span className="text-xs text-muted-foreground">{date(m.at)} · {tc('fee')} {yat(m.fee)}</span></span>
                  <span className={m.yat < 0 ? 'shrink-0 text-destructive' : 'shrink-0 text-emerald-600'}>{m.yat > 0 ? '+' : ''}{yat(m.yat)}</span>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default CoinWallet;
