import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Tiny loader hook for server-backed content. `load` should return null on
 * failure; the hook then exposes `error` so screens can show an unavailable
 * state instead of fake/demo data.
 */
export function useContent<T>(
  load: () => Promise<T | null>,
  deps: any[] = [],
): { data: T | null; loading: boolean; error: string | null; reload: () => void } {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);
  const loadRef = useRef(load);
  loadRef.current = load;

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    loadRef
      .current()
      .then((d) => {
        if (cancelled) return;
        if (d === null || d === undefined) {
          setError('Content unavailable from server');
          setData(null);
        } else {
          setData(d);
        }
      })
      .catch((e: any) => {
        if (!cancelled) setError(e?.message || 'Content unavailable from server');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tick, ...deps]);

  const reload = useCallback(() => setTick((t) => t + 1), []);
  return { data, loading, error, reload };
}
