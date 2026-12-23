import { useState } from 'react';
import { Eye, EyeOff, Lock, User } from 'lucide-react';
import { Button } from '../../../components/common/Button/Button';
import styles from './LoginForm.module.css';

interface LoginFormProps {
  username: string; password: string; busy: boolean; error: string | null;
  onUsername: (v: string) => void; onPassword: (v: string) => void;
  onSubmit: (e: React.FormEvent) => void;
}

export function LoginForm(p: LoginFormProps) {
  const [showPass, setShowPass] = useState(false);
  return (
    <form className={styles.form} onSubmit={p.onSubmit}>
      <label className={styles.field}>
        <span className={styles.label}>اسم المستخدم</span>
        <div className={styles.ctrl} dir="ltr">
          <User size={16} className={styles.ic} />
          <input className={styles.input} value={p.username} onChange={(e) => p.onUsername(e.target.value)} placeholder="admin" required autoFocus />
        </div>
      </label>
      <label className={styles.field}>
        <span className={styles.label}>كلمة المرور</span>
        <div className={styles.ctrl} dir="ltr">
          <Lock size={16} className={styles.ic} />
          <input className={styles.input} type={showPass ? 'text' : 'password'} value={p.password} onChange={(e) => p.onPassword(e.target.value)} placeholder="••••••" required />
          <button type="button" className={styles.eye} onClick={() => setShowPass((v) => !v)} aria-label="إظهار أو إخفاء كلمة المرور">
            {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        </div>
      </label>
      {p.error && <div className={styles.error}>{p.error}</div>}
      <Button type="submit" size="lg" disabled={p.busy}>{p.busy ? 'جاري التحقق...' : 'تسجيل الدخول'}</Button>
    </form>
  );
}
