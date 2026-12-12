import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { findCoin } from '@/lib/coinDemo';
import { useCoinT } from '@/i18n/coin';

type Decision = 'approved' | 'rejected';

/** Staff review queues with fictional items; decisions stay on screen and are never saved. */
const CoinAdmin: React.FC = () => {
  const { tc, num, coinName } = useCoinT();
  const [decisions, setDecisions] = useState<Record<string, Decision>>({});
  const name = (s: string) => coinName(findCoin(s)!);
  const queues = [
    { id: 'verif', title: tc('aVerif'), item: tc('aItemVerif', { name: name('DMH') }) },
    { id: 'issuance', title: tc('aIssuance'), item: tc('aItemIssuance', { name: name('DMF'), n: num(50000) }) },
    { id: 'campaign', title: tc('aCampaign'), item: tc('aItemCampaign', { name: name('DMA') }) },
    { id: 'report', title: tc('aReport'), item: tc('aItemReport', { name: name('DME') }) },
  ];
  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold">{tc('adminTitle')}</h2>
        <p className="text-sm text-muted-foreground">{tc('adminDesc')}</p>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {queues.map(q => {
          const d = decisions[q.id];
          return (
            <Card key={q.id}>
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between gap-2"><CardTitle className="text-base">{q.title}</CardTitle><Badge variant="outline">{tc('fictional')}</Badge></div>
                <CardDescription>{q.item}</CardDescription>
              </CardHeader>
              <CardContent className="flex flex-wrap items-center gap-2">
                <Badge variant={d === 'rejected' ? 'destructive' : 'secondary'} data-testid={`admin-${q.id}`}>{tc(d ?? 'pendingSt')}</Badge>
                <Button size="sm" onClick={() => setDecisions(p => ({ ...p, [q.id]: 'approved' }))}>{tc('approve')}</Button>
                <Button size="sm" variant="outline" onClick={() => setDecisions(p => ({ ...p, [q.id]: 'rejected' }))}>{tc('reject')}</Button>
              </CardContent>
            </Card>
          );
        })}
      </div>
      <Button asChild variant="link" className="px-0"><Link to="/admin">{tc('realVerif')}</Link></Button>
    </div>
  );
};

export default CoinAdmin;
