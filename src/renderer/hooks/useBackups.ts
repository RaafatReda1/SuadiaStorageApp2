import { useCallback, useEffect, useState } from 'react';
import type { BackupManifest } from '../../shared/types/backup';

export function useBackups(reloadKey: number) {
  const [defaultPath, setDefaultPath] = useState('');
  const [list, setList] = useState<BackupManifest[]>([]);
  const [useDefaultPath, setUseDefaultPath] = useState(true);
  const [customPath, setCustomPath] = useState('');
  const [folderName, setFolderName] = useState(
    `backup_${new Date().toISOString().slice(0, 10)}`,
  );
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [selectedBoardIds, setSelectedBoardIds] = useState<number[]>([]);
  const [notes, setNotes] = useState('');
  const [creating, setCreating] = useState(false);

  const load = useCallback(async () => {
    const [p, items] = await Promise.all([
      window.sdnApi.backups.getDefaultPath(),
      window.sdnApi.backups.listDefault(),
    ]);
    setDefaultPath(p);
    setList(items);
  }, []);

  useEffect(() => {
    void load();
  }, [load, reloadKey]);

  const toggleBoard = (id: number) => {
    setSelectedBoardIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const pickCustomFolder = async () => {
    const p = await window.sdnApi.backups.pickFolder();
    if (p) setCustomPath(p);
    return p;
  };

  const createBackup = async () => {
    setCreating(true);
    try {
      const m = await window.sdnApi.backups.create({
        folderName,
        useDefaultPath,
        customBasePath: useDefaultPath ? undefined : customPath,
        notes,
        filter: {
          fromDate: fromDate || undefined,
          toDate: toDate || undefined,
          boardIds: selectedBoardIds.length > 0 ? selectedBoardIds : undefined,
        },
      });
      await load();
      return m;
    } finally {
      setCreating(false);
    }
  };

  return {
    defaultPath, list, useDefaultPath, setUseDefaultPath, customPath,
    pickCustomFolder, folderName, setFolderName, fromDate, setFromDate,
    toDate, setToDate, selectedBoardIds, toggleBoard, notes, setNotes,
    creating, createBackup, reload: load,
  };
}
