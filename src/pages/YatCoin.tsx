import React from 'react';
import { useSearchParams } from 'react-router-dom';
import { Coins } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import DemoBanner from '@/components/yat-coin/DemoBanner';
import CoinMarket from '@/components/yat-coin/CoinMarket';
import CoinWallet from '@/components/yat-coin/CoinWallet';
import CoinUse from '@/components/yat-coin/CoinUse';
import CoinRules from '@/components/yat-coin/CoinRules';
import CoinAdmin from '@/components/yat-coin/CoinAdmin';
import { useStaffPermissions } from '@/hooks/useStaffPermissions';
import { useCoinT } from '@/i18n/coin';

const TABS = ['market', 'wallet', 'use', 'rules', 'admin'] as const;
const LABEL: Record<string, string> = { market: 'tMarket', wallet: 'tWallet', use: 'tUse', rules: 'tRules', admin: 'tAdmin' };

/** YAT Coin demonstration hub: fictional data only, no transaction of any kind. */
const YatCoin: React.FC = () => {
  const { tc } = useCoinT();
  const { isAdmin } = useStaffPermissions();
  const [params, setParams] = useSearchParams();
  const tabs = TABS.filter(t => t !== 'admin' || isAdmin);
  const requested = params.get('tab') ?? 'market';
  const tab = (tabs as readonly string[]).includes(requested) ? requested : 'market';
  const setTab = (value: string) => setParams(prev => { const next = new URLSearchParams(prev); next.set('tab', value); return next; }, { replace: true });

  return (
    <main className="container mx-auto max-w-6xl space-y-4 px-3 py-6 sm:px-4">
      <header className="flex items-center gap-3">
        <Coins className="h-8 w-8 shrink-0 text-primary" aria-hidden="true" />
        <div className="min-w-0">
          <h1 className="text-xl font-bold sm:text-2xl">{tc('title')}</h1>
          <p className="text-sm text-muted-foreground">{tc('subtitle')}</p>
        </div>
      </header>
      <DemoBanner />
      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="flex h-auto w-full flex-wrap justify-start gap-1">
          {tabs.map(t => <TabsTrigger key={t} value={t}>{tc(LABEL[t])}</TabsTrigger>)}
        </TabsList>
        <TabsContent value="market"><CoinMarket /></TabsContent>
        <TabsContent value="wallet"><CoinWallet /></TabsContent>
        <TabsContent value="use"><CoinUse /></TabsContent>
        <TabsContent value="rules"><CoinRules /></TabsContent>
        {isAdmin && <TabsContent value="admin"><CoinAdmin /></TabsContent>}
      </Tabs>
    </main>
  );
};

export default YatCoin;
