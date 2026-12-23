import { useCallback, useEffect, useState } from 'react';
import type { DashboardSummary } from '../../shared/types/reports';

export function useDashboard(enabled: boolean, reloadKey: number) {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(false);

  const reload = useCallback(async () => {
    if (!enabled) return;
    setLoading(true);
    try {
      const data = await window.sdnApi.dashboard.getSummary();
      setSummary(data);
    } finally {
      setLoading(false);
    }
  }, [enabled]);

  useEffect(() => {
    void reload();
  }, [reload, reloadKey]);

  return { summary, loading, reload };
}
