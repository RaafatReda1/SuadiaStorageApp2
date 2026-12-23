import { useCallback, useEffect, useState } from 'react';
import type { AuditLogRow, DevStats } from '../../shared/types/api';

export function useDevTools(enabled: boolean, reloadKey: number) {
  const [stats, setStats] = useState<DevStats | null>(null);
  const [logs, setLogs] = useState<AuditLogRow[]>([]);

  const load = useCallback(async () => {
    if (!enabled) return;
    const [s, l] = await Promise.all([
      window.sdnApi.dev.getStats(),
      window.sdnApi.dev.listAuditLogs(),
    ]);
    setStats(s);
    setLogs(l);
  }, [enabled]);

  useEffect(() => {
    void load();
  }, [load, reloadKey]);

  return { stats, logs, reload: load };
}
