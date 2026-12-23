import { useState } from 'react';
import { Moon, Sun } from 'lucide-react';
import type { LoginPayload } from '../../../shared/types/auth';
import { LoginCard } from './LoginCard/LoginCard';
import styles from './LoginPage.module.css';

interface LoginPageProps {
  error: string | null;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onLogin: (payload: LoginPayload) => Promise<unknown>;
}

export function LoginPage({ error, theme, onToggleTheme, onLogin }: LoginPageProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try { await onLogin({ username, password }); }
    catch { /* handled by useAuth */ }
    finally { setBusy(false); }
  };

  return (
    <div className={styles.page}>
      <button type="button" className={styles.themeBtn} onClick={onToggleTheme} title="تبديل المظهر">
        {theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
      </button>
      <LoginCard
        username={username} password={password} busy={busy} error={error}
        onUsername={setUsername} onPassword={setPassword} onSubmit={handleSubmit}
        onQuickFill={(u, p) => { setUsername(u); setPassword(p); }}
      />
    </div>
  );
}
