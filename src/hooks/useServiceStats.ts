import { useCallback, useEffect, useMemo, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { countMetric, loadingMetric, MetricState, unavailableMetric } from '@/lib/metricState';

type Service = 'work' | 'learning';

const keys: Record<Service, string[]> = {
  work: ['openOpportunities', 'activeTalents', 'organizations', 'successRate'],
  learning: ['availableCourses', 'activeLearners', 'instructors', 'successRate'],
};

const initialState = (service: Service) => Object.fromEntries(
  keys[service].map((key) => [key, loadingMetric()]),
) as Record<string, MetricState>;

const withTimeout = async <T,>(promise: PromiseLike<T>): Promise<T> => {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      Promise.resolve(promise),
      new Promise<T>((_, reject) => {
        timer = setTimeout(() => reject(new Error('Metric request timed out')), 15000);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
};

export function useServiceStats(service: Service) {
  const [metrics, setMetrics] = useState<Record<string, MetricState>>(() => initialState(service));
  const [revision, setRevision] = useState(0);
  const retry = useCallback(() => setRevision((value) => value + 1), []);

  useEffect(() => {
    let active = true;
    setMetrics(initialState(service));

    const update = (key: string, value: MetricState) => {
      if (active) setMetrics((current) => ({ ...current, [key]: value }));
    };

    const count = async (key: string, query: PromiseLike<{ count: number | null; error: unknown }>) => {
      try {
        const { count: value, error } = await withTimeout(query);
        update(key, countMetric(value, error));
      } catch {
        update(key, unavailableMetric('error'));
      }
    };

    if (service === 'work') {
      void count('openOpportunities', supabase.from('job_postings').select('id', { count: 'exact', head: true }).eq('status', 'open'));
      void count('activeTalents', supabase.from('profiles').select('id', { count: 'exact', head: true }).eq('user_type', 'talent'));
      void count('organizations', supabase.from('organization_profiles').select('id', { count: 'exact', head: true }));
      // Application outcomes are private to candidates and employers; no public aggregate is exposed.
      update('successRate', unavailableMetric());
    } else {
      void count('availableCourses', supabase.from('courses').select('id', { count: 'exact', head: true }));
      // Enrollment rows are private to students and their instructors.
      update('activeLearners', unavailableMetric());
      update('successRate', unavailableMetric());

      void (async () => {
        try {
          const { data, error } = await withTimeout(supabase.from('courses').select('instructor_id').limit(10000));
          if (error) throw error;
          update('instructors', { status: 'value', value: new Set((data ?? []).map((course) => course.instructor_id)).size });
        } catch {
          update('instructors', unavailableMetric('error'));
        }
      })();
    }

    return () => { active = false; };
  }, [service, revision]);

  const hasErrors = useMemo(() => Object.values(metrics).some((metric) => metric.status === 'unavailable' && metric.reason === 'error'), [metrics]);
  return { metrics, retry, hasErrors };
}
