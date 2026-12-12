import React from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AlertTriangle, TrendingDown, TrendingUp } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import DataState from '@/components/DataState';
import { DEMO_COINS, changePct, filterCoins, issuanceLeft } from '@/lib/coinDemo';
import { useCoinDemo } from '@/hooks/useCoinDemo';
import { useCoinT } from '@/i18n/coin';
import { cn } from '@/lib/utils';

const uniq = (values: string[]) => [...new Set(values)];

/** Fictional world market of Talent Coins, filtered by field, country and organisation type (kept in the URL). */
const CoinMarket: React.FC = () => {
  const { tc, yat, pct, coinName, country } = useCoinT();
  const { wallet } = useCoinDemo();
  const [params, setParams] = useSearchParams();
  const get = (k: string) => params.get(k) ?? '';
  const set = (k: string, v: string) => setParams(prev => { const next = new URLSearchParams(prev); if (v && v !== 'all') next.set(k, v); else next.delete(k); return next; }, { replace: true });
  const filters = { q: get('q'), domain: get('domain'), country: get('country'), kind: get('kind') };
  const coins = filterCoins(DEMO_COINS, filters, coinName);
  const clear = () => setParams(prev => { const next = new URLSearchParams(prev); ['q', 'domain', 'country', 'kind'].forEach(k => next.delete(k)); return next; }, { replace: true });

  const filter = (key: 'domain' | 'country' | 'kind', label: string, options: { value: string; label: string }[]) => (
    <Select value={filters[key] || 'all'} onValueChange={v => set(key, v)}>
      <SelectTrigger aria-label={label}><SelectValue /></SelectTrigger>
      <SelectContent>
        <SelectItem value="all">{label} : {tc('all')}</SelectItem>
        {options.map(o => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
      </SelectContent>
    </Select>
  );

  return (
    <div className="space-y-4">
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        <Input aria-label={tc('search')} placeholder={tc('search')} value={filters.q} onChange={e => set('q', e.target.value)} />
        {filter('domain', tc('fDomain'), uniq(DEMO_COINS.map(c => c.domain)).map(d => ({ value: d, label: tc(`dom.${d}`) })))}
        {filter('country', tc('fCountry'), uniq(DEMO_COINS.map(c => c.country)).map(c => ({ value: c, label: country(c) })))}
        {filter('kind', tc('fKind'), uniq(DEMO_COINS.map(c => c.kind)).map(k => ({ value: k, label: tc(`kind.${k}`) })))}
      </div>
      <DataState empty={coins.length === 0} emptyTitle={tc('noCoins')} emptyDescription={tc('noCoinsDesc')} action={<Button variant="outline" size="sm" onClick={clear}>{tc('clear')}</Button>}>
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {coins.map(c => {
            const change = changePct(c);
            const Trend = change < 0 ? TrendingDown : TrendingUp;
            return (
              <li key={c.symbol}>
                <Card className="h-full">
                  <CardContent className="space-y-3 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <Link to={`/yat-coin/${c.symbol}`} aria-label={`${tc('viewCoin')} ${c.symbol}`} className="font-semibold hover:underline">{coinName(c)}</Link>
                        <p className="truncate text-xs text-muted-foreground">{c.symbol} · {tc(`dom.${c.domain}`)} · {country(c.country)}</p>
                      </div>
                      <Badge variant="outline" className="shrink-0">{tc('fictional')}</Badge>
                    </div>
                    <div className="flex items-end justify-between gap-2">
                      <div>
                        <p className="text-xs text-muted-foreground">{tc('price')}</p>
                        <p className="text-lg font-bold">{yat(c.price)}</p>
                      </div>
                      <p className={cn('flex items-center gap-1 text-sm font-medium', change < 0 ? 'text-destructive' : 'text-emerald-600')}>
                        <Trend className="h-4 w-4" aria-hidden="true" />{pct(change)}
                      </p>
                    </div>
                    <p className="text-xs text-muted-foreground">{tc('volume')} : {yat(c.volume30d)}</p>
                    <div className="flex flex-wrap gap-1">
                      {issuanceLeft(c, wallet) > 0 && <Badge variant="secondary">{tc('issuanceOpen')}</Badge>}
                      {!c.liquid && <Badge variant="destructive" className="gap-1"><AlertTriangle className="h-3 w-3" aria-hidden="true" />{tc('noMarket')}</Badge>}
                    </div>
                  </CardContent>
                </Card>
              </li>
            );
          })}
        </ul>
      </DataState>
    </div>
  );
};

export default CoinMarket;
