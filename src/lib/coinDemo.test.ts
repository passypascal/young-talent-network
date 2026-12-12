import { describe, expect, it } from 'vitest';
import { riskWarnings, targetWarnings, DEMO_COINS, distribution, execute, filterCoins, findCoin, initialWallet, quote, walletSummary } from './coinDemo';

const coin = (s: string) => findCoin(s)!;

describe('YAT Coin demonstration rules', () => {
  it('charges the issuance fee on a purchase at initial issuance', () => {
    const q = quote({ type: 'issuance', symbol: 'DMA', qty: 100 }, initialWallet());
    expect(q).toMatchObject({ ok: true, gross: 100, fee: 3, delta: -103 });
  });

  it('refuses to buy more than what is left in the issuance, or once it is closed', () => {
    expect(quote({ type: 'issuance', symbol: 'DMA', qty: 4001 }, { ...initialWallet(), yat: 1e6 }).reason).toBe('exceeds_issuance');
    expect(quote({ type: 'issuance', symbol: 'DMB', qty: 1 }, initialWallet()).reason).toBe('issuance_closed');
  });

  it('does not execute a resale when there is no buyer', () => {
    const w = initialWallet();
    const res = execute({ type: 'sell', symbol: 'DME', qty: 10 }, w);
    expect(res.quote.reason).toBe('no_buyers');
    expect(res.wallet).toBe(w);
  });

  it('pays a resale at the current price minus the trading fee, which can be below the issue price', () => {
    const res = execute({ type: 'sell', symbol: 'DMB', qty: 10 }, initialWallet());
    expect(res.quote).toMatchObject({ gross: 14, fee: 0.14, delta: 13.86 });
    expect(coin('DMB').price).toBeLessThan(coin('DMB').issuePrice);
    expect(res.wallet.holdings.DMB).toBe(40);
  });

  it('charges the trading fee on both legs of a coin-to-coin exchange', () => {
    const res = execute({ type: 'swap', symbol: 'DMB', to: 'DMA', qty: 50 }, initialWallet());
    expect(res.quote.ok).toBe(true);
    expect(res.quote.toQty).toBe(51.98);
    expect(res.quote.fee).toBeCloseTo(0.7 + 0.69, 2);
    expect(res.wallet.holdings.DMB).toBeUndefined();
  });

  it('distributes only from verified reports with a positive net result', () => {
    const a = coin('DMA');
    expect(distribution(a.reports[0], a, 360)).toMatchObject({ net: 5000, pool: 500, yours: 5 });
    expect(distribution(a.reports[1], a, 360)).toMatchObject({ eligible: false, pool: 0, yours: 0 });
    const b = coin('DMB');
    expect(distribution(b.reports[0], b, 50).yours).toBe(0);
    expect(quote({ type: 'distribution', symbol: 'DME', period: '2026-S1' }, initialWallet()).reason).toBe('unverified_report');
  });

  it('pays a distribution once per report', () => {
    let w = execute({ type: 'issuance', symbol: 'DMA', qty: 360 }, initialWallet()).wallet;
    const first = execute({ type: 'distribution', symbol: 'DMA', period: '2026-S1' }, w);
    expect(first.quote.delta).toBe(5);
    w = first.wallet;
    expect(quote({ type: 'distribution', symbol: 'DMA', period: '2026-S1' }, w).reason).toBe('already_claimed');
    expect(walletSummary(w).distributed).toBe(5);
  });

  it('keeps promotion spending separate and refuses it above the balance', () => {
    const res = execute({ type: 'promo', item: 'banner', yat: 120 }, initialWallet());
    expect(res.wallet.yat).toBe(880);
    expect(walletSummary(res.wallet).promoSpent).toBe(120);
    expect(quote({ type: 'promo', item: 'banner', yat: 2000 }, initialWallet()).reason).toBe('insufficient_yat');
  });

  it('filters the market by domain, country and organisation type', () => {
    expect(filterCoins(DEMO_COINS, { kind: 'club', domain: 'sport' }).map(c => c.symbol)).toEqual(['DMC', 'DMF']);
    expect(filterCoins(DEMO_COINS, { country: 'FR' }).map(c => c.symbol)).toEqual(['DMB']);
  });

  it('does not derive price from audience: the most followed coin is the cheapest', () => {
    const top = [...DEMO_COINS].sort((x, y) => y.audience.followers - x.audience.followers)[0];
    expect(top.price).toBe(Math.min(...DEMO_COINS.map(c => c.price)));
  });

  const keys = (w: { key: string }[]) => w.map(x => x.key);

  it('warns before every purchase that the whole amount can be lost, with no guaranteed return and with fees', () => {
    for (const kind of ['issuance', 'buy'] as const) for (const c of DEMO_COINS)
      expect(keys(riskWarnings(kind, c))).toEqual(expect.arrayContaining(['totalLoss', 'noReturn', 'fee']));
    expect(riskWarnings('issuance', coin('DMA')).find(w => w.key === 'fee')!.pct).toBe(3);
    expect(riskWarnings('buy', coin('DMA')).find(w => w.key === 'fee')!.pct).toBe(1);
  });

  it('adapts purchase warnings to the coin: falling price, no buyer, no verified report, negative result', () => {
    expect(riskWarnings('buy', coin('DMB')).find(w => w.key === 'falling')!.pct).toBe(30);
    expect(keys(riskWarnings('buy', coin('DMB')))).toContain('negative');
    expect(keys(riskWarnings('buy', coin('DMA')))).toContain('rising');
    expect(keys(riskWarnings('buy', coin('DME')))).toEqual(expect.arrayContaining(['illiquid', 'noVerified']));
    expect(keys(riskWarnings('issuance', coin('DMF')))).toEqual(expect.arrayContaining(['illiquid', 'noVerified']));
  });

  it('warns before a resale about the missing buyer, the unguaranteed price and a loss against the issue price', () => {
    expect(keys(riskWarnings('sell', coin('DME')))).toEqual(['sellNoBuyer', 'sellLoss', 'sellFee']);
    expect(keys(riskWarnings('sell', coin('DMA')))).toEqual(['sellPrice', 'sellFee']);
    expect(riskWarnings('sell', coin('DMB')).find(w => w.key === 'sellLoss')!.pct).toBe(30);
  });

  it('warns before an exchange about the two fees and about the coin received', () => {
    expect(keys(riskWarnings('swap', coin('DMA')))).toEqual(['swapFees', 'swapRisks', 'sellPrice']);
    expect(keys(riskWarnings('swap', coin('DME')))).toContain('sellNoBuyer');
    expect(keys(targetWarnings(coin('DME')))).toEqual(['targetIlliquid', 'targetFalling', 'noVerified']);
    expect(targetWarnings(coin('DMC'))).toEqual([]);
  });
});
