import { useCallback, useEffect, useState } from 'react';
import type { StaffRole, StaffUser } from '../../shared/types/auth';

export function useStaffManager(enabled: boolean) {
  const [users, setUsers] = useState<StaffUser[]>([]);
  const [username, setUsername] = useState('');
  const [fullName, setFullName] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<StaffRole>('data_entry');

  const load = useCallback(async () => {
    if (!enabled) return;
    const list = await window.sdnApi.auth.listStaff();
    setUsers(list);
  }, [enabled]);

  useEffect(() => {
    void load();
  }, [load]);

  const addStaff = async () => {
    await window.sdnApi.auth.createStaff({ username, fullName, password, role });
    setUsername('');
    setFullName('');
    setPassword('');
    await load();
  };

  const toggleActive = async (u: StaffUser) => {
    await window.sdnApi.auth.updateStaff({ id: u.id, isActive: !u.isActive });
    await load();
  };

  const changeRole = async (u: StaffUser, nextRole: StaffRole) => {
    await window.sdnApi.auth.updateStaff({ id: u.id, role: nextRole });
    await load();
  };

  return {
    users, username, setUsername, fullName, setFullName, password,
    setPassword, role, setRole, addStaff, toggleActive, changeRole, reload: load,
  };
}
