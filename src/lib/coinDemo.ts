/**
 * YAT Coin demonstration model. Every coin, price, revenue and balance here is fictional:
 * nothing is read from or written to the backend and no real transaction can happen.
 */
export type CoinKind = 'talent' | 'club' | 'company';
export type CoinDomain = 'sport' | 'music' | 'tech' | 'art' | 'business';

export interface RevenueReport { period: string; revenue: number; costs: number; verified: boolean }
export interface FundedProject { id: string; target: number; raised: number }
export interface DemoCoin {
  symbol: string; letter: string; kind: CoinKind; domain: CoinDomain; country: string;
  issuePrice: number; price: number; history: number[];
  totalSupply: number; circulating: number; issuanceRemaining: number; volume30d: number;
  /** false = no counterparty on the secondary market: resale and purchase cannot execute. */
  liquid: boolean;
  /** Share of verified net revenue owed to holders, fixed before issuance. */
  holderSharePct: number;
  /** Audience indicators, shown apart from price and never used to compute it. */
  audience: { followers: number; views: number; activity: number };
  projects: FundedProject[]; reports: RevenueReport[];
}

/** Demonstration fee parameters, in percent. Not a published price list. */
export const FEES = { issuancePct: 3, tradePct: 1 };
export const MY_COIN = 'DMA';
/** Countries shown in the market configuration; none is open. Each needs its own approvals. */
/** Date the public legal status text was last reviewed; update it whenever that status changes. */
export const LEGAL_STATUS_DATE = '2026-12-12';
export const MARKETS = ['FR', 'CM', 'SN', 'NG', 'RU', 'BR', 'AE', 'ES', 'US'];

export const DEMO_COINS: DemoCoin[] = [
  { symbol: 'DMA', letter: 'A', kind: 'talent', domain: 'sport', country: 'CM', issuePrice: 1, price: 1.32, history: [1, 1.04, 1.1, 1.06, 1.18, 1.25, 1.21, 1.32], totalSupply: 100000, circulating: 36000, issuanceRemaining: 4000, volume30d: 5200, liquid: true, holderSharePct: 10, audience: { followers: 18400, views: 240000, activity: 72 }, projects: [{ id: 'training', target: 30000, raised: 24000 }, { id: 'equipment', target: 8000, raised: 8000 }], reports: [{ period: '2026-S1', revenue: 12000, costs: 7000, verified: true }, { period: '2026-S2', revenue: 9000, costs: 6500, verified: false }] },
  { symbol: 'DMB', letter: 'B', kind: 'talent', domain: 'music', country: 'FR', issuePrice: 2, price: 1.4, history: [2, 2.1, 1.95, 1.8, 1.7, 1.55, 1.5, 1.4], totalSupply: 50000, circulating: 50000, issuanceRemaining: 0, volume30d: 3100, liquid: true, holderSharePct: 8, audience: { followers: 96000, views: 1800000, activity: 88 }, projects: [{ id: 'album', target: 60000, raised: 60000 }], reports: [{ period: '2026-S1', revenue: 21000, costs: 23500, verified: true }] },
  { symbol: 'DMC', letter: 'C', kind: 'club', domain: 'sport', country: 'BR', issuePrice: 5, price: 6.1, history: [5, 5.2, 5.1, 5.6, 5.9, 5.7, 6, 6.1], totalSupply: 200000, circulating: 90000, issuanceRemaining: 10000, volume30d: 14800, liquid: true, holderSharePct: 5, audience: { followers: 41000, views: 520000, activity: 64 }, projects: [{ id: 'academy', target: 400000, raised: 310000 }], reports: [{ period: '2026-S1', revenue: 180000, costs: 151000, verified: true }] },
  { symbol: 'DMD', letter: 'D', kind: 'company', domain: 'tech', country: 'RU', issuePrice: 3, price: 3.05, history: [3, 2.9, 3.1, 3, 2.95, 3.1, 3.02, 3.05], totalSupply: 150000, circulating: 60000, issuanceRemaining: 0, volume30d: 2400, liquid: true, holderSharePct: 6, audience: { followers: 5200, views: 61000, activity: 35 }, projects: [{ id: 'product', target: 120000, raised: 96000 }], reports: [{ period: '2026-S1', revenue: 74000, costs: 58000, verified: true }] },
  { symbol: 'DME', letter: 'E', kind: 'talent', domain: 'art', country: 'SN', issuePrice: 0.5, price: 0.22, history: [0.5, 0.48, 0.41, 0.36, 0.3, 0.27, 0.24, 0.22], totalSupply: 80000, circulating: 80000, issuanceRemaining: 0, volume30d: 0, liquid: false, holderSharePct: 12, audience: { followers: 310000, views: 4200000, activity: 91 }, projects: [{ id: 'exhibition', target: 40000, raised: 40000 }], reports: [{ period: '2026-S1', revenue: 3000, costs: 2800, verified: false }] },
  { symbol: 'DMF', letter: 'F', kind: 'club', domain: 'sport', country: 'NG', issuePrice: 4, price: 4, history: [4, 4, 4, 4, 4, 4, 4, 4], totalSupply: 120000, circulating: 20000, issuanceRemaining: 50000, volume30d: 0, liquid: false, holderSharePct: 7, audience: { followers: 9800, views: 130000, activity: 58 }, projects: [{ id: 'stadium', target: 280000, raised: 80000 }], reports: [] },
  { symbol: 'DMG', letter: 'G', kind: 'company', domain: 'business', country: 'AE', issuePrice: 10, price: 13.4, history: [10, 10.4, 11.2, 11, 12.1, 12.8, 13, 13.4], totalSupply: 60000, circulating: 45000, issuanceRemaining: 0, volume30d: 22000, liquid: true, holderSharePct: 4, audience: { followers: 2100, views: 18000, activity: 22 }, projects: [{ id: 'expansion', target: 450000, raised: 450000 }], reports: [{ period: '2026-S1', revenue: 520000, costs: 410000, verified: true }] },
  { symbol: 'DMH', letter: 'H', kind: 'talent', domain: 'tech', country: 'ES', issuePrice: 1.5, price: 1.62, history: [1.5, 1.45, 1.52, 1.6, 1.58, 1.66, 1.6, 1.62], totalSupply: 40000, circulating: 12000, issuanceRemaining: 8000, volume30d: 900, liquid: true, holderSharePct: 9, audience: { followers: 1500, views: 22000, activity: 40 }, projects: [{ id: 'studio', target: 18000, raised: 12000 }], reports: [{ period: '2026-S1', revenue: 6000, costs: 6000, verified: true }] },
];

export const PROMO_ITEMS = [
  { id: 'boost', kind: 'promo', yat: 50 }, { id: 'post', kind: 'promo', yat: 20 },
  { id: 'banner', kind: 'promo', yat: 120 }, { id: 'service', kind: 'service', yat: 40 },
] as const;

export type MovementType = 'issuance' | 'buy' | 'sell' | 'swap' | 'promo' | 'service' | 'distribution';
export interface Movement { id: number; at: string; type: MovementType; symbol?: string; to?: string; qty?: number; toQty?: number; item?: string; yat: number; fee: number }
export interface DemoWallet { yat: number; holdings: Record<string, number>; issued: Record<string, number>; claimed: string[]; movements: Movement[] }

/** One simulated order; which fields are used depends on its type. */
export interface Order { type: MovementType; symbol?: string; to?: string; qty?: number; item?: string; yat?: number; period?: string }

export type Reason = 'invalid' | 'issuance_closed' | 'exceeds_issuance' | 'insufficient_yat' | 'insufficient_coins' | 'no_buyers' | 'no_sellers' | 'unverified_report' | 'already_claimed' | 'no_distribution' | 'same_coin';
export interface Quote { ok: boolean; reason?: Reason; gross: number; fee: number; /** Signed change of the YAT balance. */ delta: number; toQty?: number }

const r2 = (n: number) => Math.round(n * 100) / 100;
const fail = (reason: Reason): Quote => ({ ok: false, reason, gross: 0, fee: 0, delta: 0 });
export const findCoin = (symbol?: string, coins = DEMO_COINS) => coins.find(c => c.symbol === symbol);
export const initialWallet = (): DemoWallet => ({ yat: 1000, holdings: { DMB: 50, DME: 200 }, issued: {}, claimed: [], movements: [] });

export const changePct = (coin: DemoCoin) => r2(((coin.price - coin.history[0]) / coin.history[0]) * 100);
export const issuanceLeft = (coin: DemoCoin, wallet: DemoWallet) => coin.issuanceRemaining - (wallet.issued[coin.symbol] ?? 0);

/** Holder distribution for one report: only verified reports with a positive net result pay anything. */
export function distribution(report: RevenueReport, coin: DemoCoin, holding: number) {
  const net = report.revenue - report.costs;
  const pool = report.verified && net > 0 ? (net * coin.holderSharePct) / 100 : 0;
  const perCoin = coin.circulating > 0 ? pool / coin.circulating : 0;
  return { eligible: report.verified, net, pool: r2(pool), perCoin, yours: r2(perCoin * holding) };
}

export function quote(order: Order, wallet: DemoWallet, coins = DEMO_COINS): Quote {
  if (order.type === 'promo' || order.type === 'service') {
    if (!(order.yat > 0)) return fail('invalid');
    return order.yat > wallet.yat ? fail('insufficient_yat') : { ok: true, gross: order.yat, fee: 0, delta: -order.yat };
  }
  const coin = findCoin(order.symbol, coins);
  if (!coin) return fail('invalid');
  const held = wallet.holdings[coin.symbol] ?? 0;
  if (order.type === 'distribution') {
    const report = coin.reports.find(r => r.period === order.period);
    if (!report) return fail('invalid');
    if (!report.verified) return fail('unverified_report');
    if (held <= 0) return fail('insufficient_coins');
    if (wallet.claimed.includes(`${coin.symbol}:${report.period}`)) return fail('already_claimed');
    const amount = distribution(report, coin, held).yours;
    return amount > 0 ? { ok: true, gross: amount, fee: 0, delta: amount } : fail('no_distribution');
  }
  if (!Number.isFinite(order.qty) || order.qty <= 0) return fail('invalid');
  if (order.type === 'issuance') {
    const left = issuanceLeft(coin, wallet);
    if (left <= 0) return fail('issuance_closed');
    if (order.qty > left) return fail('exceeds_issuance');
    const gross = r2(order.qty * coin.issuePrice), fee = r2((gross * FEES.issuancePct) / 100);
    return gross + fee > wallet.yat ? fail('insufficient_yat') : { ok: true, gross, fee, delta: -r2(gross + fee) };
  }
  if (order.type === 'buy') {
    if (!coin.liquid) return fail('no_sellers');
    const gross = r2(order.qty * coin.price), fee = r2((gross * FEES.tradePct) / 100);
    return gross + fee > wallet.yat ? fail('insufficient_yat') : { ok: true, gross, fee, delta: -r2(gross + fee) };
  }
  if (order.qty > held) return fail('insufficient_coins');
  if (!coin.liquid) return fail('no_buyers');
  const gross = r2(order.qty * coin.price), sellFee = r2((gross * FEES.tradePct) / 100);
  if (order.type === 'sell') return { ok: true, gross, fee: sellFee, delta: r2(gross - sellFee) };
  // Swap: sold for YAT Coin, then the proceeds buy the other coin; each leg pays the trading fee.
  const target = findCoin(order.to, coins);
  if (!target) return fail('invalid');
  if (target.symbol === coin.symbol) return fail('same_coin');
  if (!target.liquid) return fail('no_sellers');
  const proceeds = gross - sellFee;
  const toQty = Math.floor((proceeds / (target.price * (1 + FEES.tradePct / 100))) * 100) / 100;
  if (toQty <= 0) return fail('invalid');
  const buyGross = toQty * target.price, buyFee = r2((buyGross * FEES.tradePct) / 100);
  return { ok: true, gross, fee: r2(sellFee + buyFee), delta: r2(proceeds - buyGross - buyFee), toQty };
}

/** Applies an order to the demonstration wallet; a refused order leaves it unchanged. */
export function execute(order: Order, wallet: DemoWallet, coins = DEMO_COINS, at = new Date().toISOString()): { wallet: DemoWallet; quote: Quote } {
  const q = quote(order, wallet, coins);
  if (!q.ok) return { wallet, quote: q };
  const holdings = { ...wallet.holdings }, issued = { ...wallet.issued }, claimed = [...wallet.claimed];
  const add = (s: string, n: number) => { holdings[s] = r2((holdings[s] ?? 0) + n); if (holdings[s] <= 0) delete holdings[s]; };
  const move: Movement = { id: wallet.movements.length + 1, at, type: order.type, yat: q.delta, fee: q.fee };
  if (order.type === 'promo' || order.type === 'service') move.item = order.item;
  else {
    move.symbol = order.symbol;
    if (order.type === 'distribution') claimed.push(`${order.symbol}:${order.period}`);
    else {
      move.qty = order.qty;
      if (order.type === 'issuance') { add(order.symbol, order.qty); issued[order.symbol] = (issued[order.symbol] ?? 0) + order.qty; }
      if (order.type === 'buy') add(order.symbol, order.qty);
      if (order.type === 'sell') add(order.symbol, -order.qty);
      if (order.type === 'swap') { add(order.symbol, -order.qty); add(order.to, q.toQty!); move.to = order.to; move.toQty = q.toQty; }
    }
  }
  return { wallet: { yat: r2(wallet.yat + q.delta), holdings, issued, claimed, movements: [move, ...wallet.movements] }, quote: q };
}

export interface CoinFilters { q?: string; domain?: string; country?: string; kind?: string }
export function filterCoins(coins: DemoCoin[], f: CoinFilters, nameOf: (c: DemoCoin) => string = c => c.symbol) {
  const q = (f.q ?? '').trim().toLowerCase();
  return coins.filter(c => (!f.domain || c.domain === f.domain) && (!f.country || c.country === f.country) && (!f.kind || c.kind === f.kind)
    && (!q || c.symbol.toLowerCase().includes(q) || nameOf(c).toLowerCase().includes(q)));
}

export function walletSummary(wallet: DemoWallet, coins = DEMO_COINS) {
  const held = Object.entries(wallet.holdings).map(([symbol, qty]) => ({ coin: findCoin(symbol, coins)!, qty })).filter(h => h.coin)
    .map(h => ({ ...h, value: r2(h.qty * h.coin.price) }));
  const sum = (types: MovementType[]) => r2(wallet.movements.filter(m => types.includes(m.type)).reduce((s, m) => s + Math.abs(m.yat), 0));
  return { held, portfolio: r2(held.reduce((s, h) => s + h.value, 0)), promoSpent: sum(['promo', 'service']), distributed: sum(['distribution']) };
}

export type TradeKind = 'issuance' | 'buy' | 'sell' | 'swap';
export interface Warning { key: string; pct?: number }

const stateWarnings = (coin: DemoCoin): Warning[] => {
  const verified = coin.reports.filter(r => r.verified);
  const last = verified[verified.length - 1];
  return [
    ...(!coin.liquid ? [{ key: 'illiquid' }] : []),
    ...(!last ? [{ key: 'noVerified' }] : last.revenue - last.costs <= 0 ? [{ key: 'negative' }] : []),
  ];
};

/** Risk warnings shown before a simulated order starts; they depend on the order type and on the coin's situation. */
export function riskWarnings(kind: TradeKind, coin: DemoCoin): Warning[] {
  const change = changePct(coin);
  if (kind === 'issuance') return [{ key: 'issuance' }, { key: 'totalLoss' }, { key: 'noReturn' }, { key: 'fee', pct: FEES.issuancePct }, ...stateWarnings(coin)];
  if (kind === 'buy') return [{ key: 'totalLoss' }, { key: 'noReturn' }, { key: 'fee', pct: FEES.tradePct },
    ...(change < 0 ? [{ key: 'falling', pct: -change }] : change > 0 ? [{ key: 'rising', pct: change }] : []), ...stateWarnings(coin)];
  const exit: Warning[] = [coin.liquid ? { key: 'sellPrice' } : { key: 'sellNoBuyer' }];
  if (kind === 'sell') return [...exit, ...(change < 0 ? [{ key: 'sellLoss', pct: -change }] : []), { key: 'sellFee', pct: FEES.tradePct }];
  return [{ key: 'swapFees', pct: FEES.tradePct }, { key: 'swapRisks' }, ...exit];
}

/** Warnings about the coin received in an exchange, shown once it is chosen. */
export function targetWarnings(target: DemoCoin): Warning[] {
  const change = changePct(target);
  return [...(!target.liquid ? [{ key: 'targetIlliquid' }] : []), ...(change < 0 ? [{ key: 'targetFalling', pct: -change }] : []),
    ...stateWarnings(target).filter(w => w.key !== 'illiquid')];
}
