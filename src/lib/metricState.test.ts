import { describe, expect, it } from 'vitest';
import { countMetric, percentageMetric } from './metricState';

describe('service metric states', () => {
  it('keeps a real zero distinct from an unavailable value', () => {
    expect(countMetric(0)).toEqual({ status: 'value', value: 0 });
  });

  it('does not turn a failed count into zero', () => {
    expect(countMetric(null, new Error('failed')).status).toBe('unavailable');
  });

  it('marks a rate without denominator as unavailable', () => {
    expect(percentageMetric(0, 0).status).toBe('unavailable');
  });

  it('calculates a real completion rate', () => {
    expect(percentageMetric(1, 4)).toEqual({ status: 'value', value: 25, suffix: '%' });
  });
});
