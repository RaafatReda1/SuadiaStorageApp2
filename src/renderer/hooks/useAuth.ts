import { useCallback, useEffect, useState } from 'react';
import type { LoginPayload, StaffUser } from '../../shared/types/auth';

export function useAuth() {
  const [user, setUser] = useState<StaffUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    window.sdnApi.auth
      .getCurrentUser()
      .then(setUser)
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, []);

  const login = useCallback(async (payload: LoginPayload) => {
    setError(null);
    try {
      const logged = await window.sdnApi.auth.login(payload);
      setUser(logged);
      return logged;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'فشل تسجيل الدخول';
      setError(msg);
      throw err;
    }
  }, []);

  const logout = useCallback(async () => {
    await window.sdnApi.auth.logout();
    setUser(null);
  }, []);

  return { user, loading, error, setError, login, logout };
}
