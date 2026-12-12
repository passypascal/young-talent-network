import React, { useState } from 'react';
import { Megaphone, Sparkles } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { PROMO_ITEMS, quote } from '@/lib/coinDemo';
import { useCoinDemo } from '@/hooks/useCoinDemo';
import { useCoinT } from '@/i18n/coin';

/** Simulated spending of YAT Coin on promotion, advertising and platform services. */
const CoinUse: React.FC = () => {
  const { tc, yat } = useCoinT();
  const { wallet, run } = useCoinDemo();
  const [last, setLast] = useState<string | null>(null);
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{tc('useTitle')}</CardTitle>
        <CardDescription>{tc('useDesc')} {tc('balance')} : <span data-testid="use-balance">{yat(wallet.yat)}</span></CardDescription>
      </CardHeader>
      <CardContent>
        <ul className="grid gap-3 sm:grid-cols-2">
          {PROMO_ITEMS.map(item => {
            const order = { type: item.kind, item: item.id, yat: item.yat } as const;
            const q = quote(order, wallet);
            const Icon = item.kind === 'promo' ? Megaphone : Sparkles;
            return (
              <li key={item.id} className="flex items-center justify-between gap-3 rounded-lg border p-3">
                <div className="flex min-w-0 items-center gap-3">
                  <Icon className="h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
                  <div className="min-w-0">
                    <p className="text-sm font-medium">{tc(`u.${item.id}`)}</p>
                    <p className="text-xs text-muted-foreground">{yat(item.yat)}</p>
                    {!q.ok && <p className="text-xs text-destructive">{tc(`r.${q.reason}`)}</p>}
                    {last === item.id && <p role="status" className="text-xs text-emerald-600">{tc('done')}</p>}
                  </div>
                </div>
                <Button size="sm" variant="outline" disabled={!q.ok} aria-label={`${tc('simSpend')} : ${tc(`u.${item.id}`)}`} onClick={() => { if (run(order).ok) setLast(item.id); }}>{tc('simSpend')}</Button>
              </li>
            );
          })}
        </ul>
      </CardContent>
    </Card>
  );
};

export default CoinUse;
