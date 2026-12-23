import { useCallback, useEffect, useState } from 'react';
import type { AppErrorRow, AuditLogRow, DevStats } from '../../shared/types/api';

export function useDevTools(enabled: boolean, reloadKey: number) {
  const [stats, setStats] = useState<DevStats | null>(null);
  const [logs, setLogs] = useState<AuditLogRow[]>([]);
  const [errors, setErrors] = useState<AppErrorRow[]>([]);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    if (!enabled) return;
    setLoading(true);
    try {
      const [s, l, e] = await Promise.all([
        window.sdnApi.dev.getStats(),
        window.sdnApi.dev.listAuditLogs(),
        window.sdnApi.dev.listErrors ? window.sdnApi.dev.listErrors().catch(() => []) : Promise.resolve([]),
      ]);
      setStats(s);
      setLogs(Array.isArray(l) ? l : []);
      setErrors(Array.isArray(e) ? e : []);
    } finally {
      setLoading(false);
    }
  }, [enabled]);

  useEffect(() => {
    void load();
  }, [load, reloadKey]);

  return { stats, logs, errors, loading, reload: load };
}
