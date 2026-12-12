export type MetricState =
  | { status: 'loading' }
  | { status: 'value'; value: number; suffix?: string }
  | { status: 'unavailable'; reason: 'error' | 'not-available' };

export const loadingMetric = (): MetricState => ({ status: 'loading' });
export const unavailableMetric = (reason: 'error' | 'not-available' = 'not-available'): MetricState => ({ status: 'unavailable', reason });

export function countMetric(count: number | null, error?: unknown): MetricState {
  if (error) return unavailableMetric('error');
  return { status: 'value', value: count ?? 0 };
}

export function percentageMetric(part: number, total: number, error?: unknown): MetricState {
  if (error) return unavailableMetric('error');
  if (total <= 0) return unavailableMetric();
  return { status: 'value', value: Math.round((part / total) * 100), suffix: '%' };
}
