import { useCallback, useEffect, useState } from 'react';
import type { LoginPayload, StaffUser } from '../../shared/types/auth';

export function useAuth() {
  const [user, setUser] = useState<StaffUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [justLoggedIn, setJustLoggedIn] = useState(false);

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
      setJustLoggedIn(true);
      setUser(logged);
      return logged;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'فشل تسجيل الدخول';
      setError(msg);
      throw err;
    }
  }, []);

  const dismissWelcome = useCallback(() => setJustLoggedIn(false), []);
  const updateUser = useCallback((next: StaffUser) => setUser(next), []);

  const saveMyAvatar = useCallback(async (avatarData: string | null): Promise<StaffUser> => {
    const save = window.sdnApi.auth.updateMyAvatar;
    if (!save) throw new Error('يرجى إعادة تشغيل التطبيق لتفعيل رفع الصور');
    try {
      const updated = await save(avatarData);
      setUser(updated);
      return updated;
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (/No handler registered/i.test(msg)) {
        throw new Error('تم تحديث البرنامج — يرجى إعادة تشغيل التطبيق (أو كتابة rs في الطرفية) لتفعيل رفع الصور');
      }
      throw err;
    }
  }, []);

  const pickAndSaveAvatar = useCallback(async (): Promise<StaffUser | null> => {
    const pick = window.sdnApi.auth.pickAvatarImage;
    if (!pick) throw new Error('يرجى إعادة تشغيل التطبيق لتفعيل رفع الصور');
    try {
      const dataUrl = await pick();
      if (!dataUrl) return null;
      return await saveMyAvatar(dataUrl);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (/No handler registered/i.test(msg)) {
        throw new Error('تم تحديث البرنامج — يرجى إعادة تشغيل التطبيق (أو كتابة rs في الطرفية) لتفعيل رفع الصور');
      }
      throw err;
    }
  }, [saveMyAvatar]);

  const logout = useCallback(async () => {
    await window.sdnApi.auth.logout();
    setJustLoggedIn(false);
    setUser(null);
  }, []);

  return { user, loading, error, setError, justLoggedIn, dismissWelcome, updateUser, saveMyAvatar, pickAndSaveAvatar, login, logout };
}
