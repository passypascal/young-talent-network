import { describe, expect, it } from 'vitest';
import { coinDicts } from './coin';

describe('YAT Coin translations', () => {
  it('has every key in the six languages', () => {
    const keys = Object.keys(coinDicts.en).sort();
    for (const lang of ['fr', 'ru', 'es', 'ar', 'pt']) expect(Object.keys(coinDicts[lang]).sort()).toEqual(keys);
  });
});

describe('YAT Coin risk warnings', () => {
  it('has a text for every warning key', async () => {
    const { DEMO_COINS, riskWarnings, targetWarnings } = await import('@/lib/coinDemo');
    for (const c of DEMO_COINS) for (const w of [...(['issuance', 'buy', 'sell', 'swap'] as const).flatMap(k => riskWarnings(k, c)), ...targetWarnings(c)])
      expect(coinDicts.en[`w.${w.key}`]).toBeTruthy();
  });
});
