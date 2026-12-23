import { describe, expect, it } from 'vitest';
import { WORK_STRINGS } from './work';

describe('YAT Work strings', () => {
  it('has a non-empty text in each of the six languages for every key', () => {
    const incomplete = Object.entries(WORK_STRINGS).filter(([, v]) => v.length !== 6 || v.some((s) => !s.trim())).map(([k]) => k);
    expect(incomplete).toEqual([]);
  });

  it('keeps the same placeholders in every language', () => {
    const marks = (s: string) => (s.match(/\{[a-z]+\}/g) ?? []).sort().join();
    const broken = Object.entries(WORK_STRINGS).filter(([, v]) => v.some((s) => marks(s) !== marks(v[0]))).map(([k]) => k);
    expect(broken).toEqual([]);
  });
});
