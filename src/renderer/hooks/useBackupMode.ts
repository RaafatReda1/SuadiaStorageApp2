import { useCallback, useEffect, useState } from 'react';
import type { BackupModeState } from '../../shared/types/backup';

export function useBackupMode(onRefreshData?: () => void) {
  const [state, setState] = useState<BackupModeState>({
    isActive: false,
    manifest: null,
  });

  const refresh = useCallback(async () => {
    const next = await window.sdnApi.backups.getState();
    setState(next);
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const openPreview = useCallback(
    async (folderPath: string) => {
      const next = await window.sdnApi.backups.openPreview(folderPath);
      setState(next);
      onRefreshData?.();
      return next;
    },
    [onRefreshData],
  );

  const closePreview = useCallback(async () => {
    const next = await window.sdnApi.backups.closePreview();
    setState(next);
    onRefreshData?.();
    return next;
  }, [onRefreshData]);

  return { backupMode: state, refresh, openPreview, closePreview };
}
