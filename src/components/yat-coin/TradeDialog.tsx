import React, { useEffect, useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DEMO_COINS, FEES, findCoin, quote, riskWarnings, targetWarnings, type DemoCoin, type Order, type Warning } from '@/lib/coinDemo';
import { useCoinDemo } from '@/hooks/useCoinDemo';
import { useCoinT } from '@/i18n/coin';

export type TradeMode = 'issuance' | 'buy' | 'sell' | 'swap';
const TITLE: Record<TradeMode, string> = { issuance: 'simIssuance', buy: 'simBuy', sell: 'simSell', swap: 'simSwap' };

interface Props { coin: DemoCoin; mode: TradeMode | null; onClose: () => void }

/** Shows the risks of the order first, then quotes and records it; the risk acknowledgement is required before confirming. */
const TradeDialog: React.FC<Props> = ({ coin, mode, onClose }) => {
  const { tc, yat, num, coinName } = useCoinT();
  const { wallet, run } = useCoinDemo();
  const others = DEMO_COINS.filter(c => c.symbol !== coin.symbol);
  const [qty, setQty] = useState('10');
  const [to, setTo] = useState(others[0].symbol);
  const [ack, setAck] = useState(false);
  const [done, setDone] = useState(false);
  const [warned, setWarned] = useState(false);
  useEffect(() => { if (mode) { setQty('10'); setAck(false); setDone(false); setWarned(false); } }, [mode]);
  if (!mode) return null;

  const n = Number(qty.replace(',', '.'));
  const order: Order = mode === 'swap' ? { type: 'swap', symbol: coin.symbol, to, qty: n } : { type: mode, symbol: coin.symbol, qty: n };
  const q = quote(order, wallet);
  const feePct = mode === 'issuance' ? FEES.issuancePct : FEES.tradePct;
  const confirm = () => { if (run(order).ok) setDone(true); };
  const warnings = (items: Warning[], id: string, title: string) => (
    <div role="alert" data-testid={id} className="space-y-2 rounded-md border border-destructive/40 bg-destructive/5 p-3">
      <p className="flex items-center gap-2 text-sm font-semibold text-destructive"><AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />{title}</p>
      <ul className="list-disc space-y-1 ps-5 text-sm">{items.map(w => <li key={w.key}>{tc(`w.${w.key}`, w.pct !== undefined ? { pct: num(w.pct) } : undefined)}</li>)}</ul>
    </div>
  );
  const targetRisks = mode === 'swap' ? targetWarnings(findCoin(to)!) : [];

  return (
    <Dialog open onOpenChange={open => { if (!open) onClose(); }}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{tc(TITLE[mode])} — {coinName(coin)}</DialogTitle>
          <DialogDescription className="font-medium text-destructive">{tc('simTitle')}</DialogDescription>
        </DialogHeader>
        {done ? (
          <p role="status" className="rounded-md bg-muted p-3 text-sm">{tc('done')}</p>
        ) : !warned ? warnings(riskWarnings(mode, coin), 'risk-warnings', tc('wTitle')) : (
          <div className="space-y-4">
            <div className="space-y-1">
              <Label htmlFor="coin-qty">{tc('qty')} ({coin.symbol})</Label>
              <Input id="coin-qty" inputMode="decimal" value={qty} onChange={e => setQty(e.target.value)} />
            </div>
            {mode === 'swap' && (
              <div className="space-y-1">
                <Label>{tc('target')}</Label>
                <Select value={to} onValueChange={setTo}>
                  <SelectTrigger aria-label={tc('target')}><SelectValue /></SelectTrigger>
                  <SelectContent>{others.map(c => <SelectItem key={c.symbol} value={c.symbol}>{coinName(c)} ({c.symbol})</SelectItem>)}</SelectContent>
                </Select>
              </div>
            )}
            {targetRisks.length > 0 && warnings(targetRisks, 'target-warnings', tc('wTargetTitle'))}
            {q.ok ? (
              <dl className="space-y-1 rounded-md border p-3 text-sm">
                <div className="flex justify-between gap-2"><dt>{tc('gross')}</dt><dd>{yat(q.gross)}</dd></div>
                <div className="flex justify-between gap-2"><dt>{tc('fee')} ({mode === 'swap' ? `2 × ${feePct}` : feePct} %)</dt><dd data-testid="trade-fee">{yat(q.fee)}</dd></div>
                {q.toQty !== undefined && <div className="flex justify-between gap-2"><dt>{tc('receive')}</dt><dd>{num(q.toQty)} {to}</dd></div>}
                <div className="flex justify-between gap-2 border-t pt-1 font-semibold"><dt>{tc('total')}</dt><dd data-testid="trade-total">{yat(q.delta)}</dd></div>
              </dl>
            ) : (
              <p role="alert" className="rounded-md border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive">{tc(`r.${q.reason}`)}</p>
            )}
            <div className="flex items-start gap-2">
              <Checkbox id="coin-ack" checked={ack} onCheckedChange={v => setAck(v === true)} className="mt-0.5" />
              <Label htmlFor="coin-ack" className="text-sm font-normal leading-snug">{tc('ack')}</Label>
            </div>
          </div>
        )}
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>{tc('close')}</Button>
          {!done && !warned && <Button onClick={() => setWarned(true)} data-testid="risk-continue">{tc('wContinue')}</Button>}
          {!done && warned && <Button onClick={confirm} disabled={!q.ok || !ack}>{tc('confirm')}</Button>}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default TradeDialog;
