import { useState } from 'react';
import { Moon, Sun } from 'lucide-react';
import type { LoginPayload } from '../../../shared/types/auth';
import { SdnLogo } from '../../components/common/SdnLogo/SdnLogo';
import { LoginBackdrop } from './LoginBackdrop/LoginBackdrop';
import { LoginCard } from './LoginCard/LoginCard';
import styles from './LoginPage.module.css';

interface LoginPageProps {
  error: string | null; theme: 'light' | 'dark';
  onToggleTheme: () => void; onLogin: (payload: LoginPayload) => Promise<unknown>;
}

export function LoginPage({ error, theme, onToggleTheme, onLogin }: LoginPageProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true);
    try { await onLogin({ username, password }); }
    catch { /* handled by useAuth */ }
    finally { setBusy(false); }
  };

  return (
    <div className={styles.page}>
      <section className={styles.visual}>
        <LoginBackdrop contained />
        <div className={styles.brand}>
          <SdnLogo size="lg" />
          <p className={styles.tagline}>نظام متكامل لإدارة مخزون ألواح الرخام والخشب</p>
          <div className={styles.tags}><span>المخزون الحي</span><i>•</i><span>القص المرئي</span><i>•</i><span>التقارير الفورية</span></div>
        </div>
      </section>
      <section className={styles.panel}>
        <button type="button" className={styles.themeBtn} onClick={onToggleTheme} title="تبديل المظهر" aria-label="تبديل المظهر">
          {theme === 'light' ? <Moon size={17} /> : <Sun size={17} />}
        </button>
        <LoginCard username={username} password={password} busy={busy} error={error} onUsername={setUsername} onPassword={setPassword} onSubmit={handleSubmit} onQuickFill={(u, p) => { setUsername(u); setPassword(p); }} />
      </section>
    </div>
  );
}
