import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Eye, EyeOff } from 'lucide-react';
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
        <input className={styles.input} dir="ltr" value={p.username} onChange={(e) => p.onUsername(e.target.value)} placeholder="username" required autoFocus />
      </label>
      <label className={styles.field}>
        <span className={styles.label}>كلمة المرور</span>
        <div className={styles.passWrap} dir="ltr">
          <input className={styles.passInput} type={showPass ? 'text' : 'password'} value={p.password} onChange={(e) => p.onPassword(e.target.value)} placeholder="••••••" required />
          <button type="button" className={styles.eye} onClick={() => setShowPass((v) => !v)} aria-label="إظهار أو إخفاء كلمة المرور">
            {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        </div>
      </label>
      <AnimatePresence>
        {p.error && (
          <motion.div className={styles.error} initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            {p.error}
          </motion.div>
        )}
      </AnimatePresence>
      <motion.button type="submit" disabled={p.busy} className={styles.submit} whileTap={{ scale: 0.985 }}>
        {p.busy ? 'جاري التحقق...' : 'تسجيل الدخول'}
      </motion.button>
    </form>
  );
}
