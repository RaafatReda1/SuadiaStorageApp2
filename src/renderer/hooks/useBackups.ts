import { useCallback, useEffect, useState } from 'react';
import type { BackupManifest } from '../../shared/types/backup';
import { computeBackupDatePreset, type BackupDatePreset } from '../utils/backupPresets';

export function useBackups(reloadKey: number) {
  const [defaultPath, setDefaultPath] = useState('');
  const [list, setList] = useState<BackupManifest[]>([]);
  const [scopeMode, setScopeMode] = useState<'full' | 'custom'>('full');
  const [useDefaultPath, setUseDefaultPath] = useState(true);
  const [customPath, setCustomPath] = useState('');
  const [folderName, setFolderName] = useState(`backup_${new Date().toISOString().slice(0, 10)}`);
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
    setSelectedBoardIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };
  const clearBoards = () => setSelectedBoardIds([]);
  const selectAllBoards = (ids: number[]) => setSelectedBoardIds(ids);

  const applyDatePreset = (preset: BackupDatePreset) => {
    const res = computeBackupDatePreset(preset);
    setFromDate(res.fromDate);
    setToDate(res.toDate);
    if (/^(backup_|archive_|full_backup_)/.test(folderName) || !folderName.trim()) {
      setFolderName(res.suggestedName);
    }
  };

  const pickCustomFolder = async () => {
    const p = await window.sdnApi.backups.pickFolder();
    if (p) setCustomPath(p);
    return p;
  };

  const createQuickFullBackup = async () => {
    setCreating(true);
    try {
      const now = new Date();
      const stamp = `${now.toISOString().slice(0, 10)}_${String(now.getHours()).padStart(2, '0')}${String(now.getMinutes()).padStart(2, '0')}`;
      const m = await window.sdnApi.backups.create({
        folderName: `full_backup_${stamp}`,
        useDefaultPath: true,
        notes: 'نسخة شاملة فورية لجميع البيانات',
        filter: {},
      });
      await load();
      return m;
    } finally {
      setCreating(false);
    }
  };

  const createBackup = async () => {
    if (!folderName.trim()) throw new Error('يرجى إدخال اسم مجلد النسخة الاحتياطية');
    setCreating(true);
    try {
      const filter = scopeMode === 'full'
        ? {}
        : {
            fromDate: fromDate || undefined,
            toDate: toDate || undefined,
            boardIds: selectedBoardIds.length > 0 ? selectedBoardIds : undefined,
          };
      const m = await window.sdnApi.backups.create({
        folderName,
        useDefaultPath,
        customBasePath: useDefaultPath ? undefined : customPath,
        notes,
        filter,
      });
      const now = new Date();
      setFolderName(`backup_${now.toISOString().slice(0, 10)}_${String(now.getHours()).padStart(2, '0')}${String(now.getMinutes()).padStart(2, '0')}`);
      setNotes('');
      setSelectedBoardIds([]);
      setFromDate('');
      setToDate('');
      await load();
      return m;
    } finally {
      setCreating(false);
    }
  };

  return {
    defaultPath, list, scopeMode, setScopeMode, useDefaultPath, setUseDefaultPath,
    customPath, pickCustomFolder, folderName, setFolderName, fromDate, setFromDate,
    toDate, setToDate, selectedBoardIds, toggleBoard, clearBoards, selectAllBoards,
    applyDatePreset, notes, setNotes, creating, createBackup, createQuickFullBackup, reload: load,
  };
}
