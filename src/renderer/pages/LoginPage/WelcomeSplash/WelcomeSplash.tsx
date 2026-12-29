import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ShieldCheck } from 'lucide-react';
import type { StaffUser } from '../../../../shared/types/auth';
import { UserAvatar } from '../../../components/common/UserAvatar/UserAvatar';
import { motionTokens } from '../../../utils/motionTokens';
import { ROLE_META } from '../../../utils/roleMeta';
import { LoginBackdrop } from '../LoginBackdrop/LoginBackdrop';
import styles from './WelcomeSplash.module.css';

interface WelcomeSplashProps { user: StaffUser | null; onDone: () => void; }

export function WelcomeSplash({ user, onDone }: WelcomeSplashProps) {
  useEffect(() => {
    if (!user) return;
    const t = window.setTimeout(onDone, 2100);
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === 'Escape') onDone(); };
    window.addEventListener('keydown', onKey);
    return () => { window.clearTimeout(t); window.removeEventListener('keydown', onKey); };
  }, [user, onDone]);

  const meta = user ? ROLE_META[user.role] : null;
  return (
    <AnimatePresence>
      {user && meta && (
        <motion.div
          className={styles.splash} onClick={onDone}
          initial={{ opacity: 1 }} animate={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 1.03 }} transition={{ duration: 0.42, ease: 'easeInOut' }}
        >
          <LoginBackdrop />
          <div className={styles.center}>
            <motion.div className={styles.avatarWrap} initial={{ scale: 0.72, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={motionTokens.spring.gentle}>
              <span className={styles.ring} style={{ borderColor: meta.accent }} />
              <UserAvatar name={user.fullName} role={user.role} avatarData={user.avatarData} size="xl" />
            </motion.div>
            <motion.span className={styles.greet} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.14 }}>أهلاً بعودتك</motion.span>
            <motion.h1 className={styles.name} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.22 }}>{user.fullName}</motion.h1>
            <motion.div className={styles.rolePill} style={{ background: meta.avatarBg, color: meta.avatarFg, borderColor: meta.accent }} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.34 }}>
              <ShieldCheck size={15} /><span>{meta.labelAr}</span>
            </motion.div>
            <motion.p className={styles.desc} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.44 }}>{meta.descAr}</motion.p>
            <div className={styles.progress}><motion.span initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: 1.95, ease: 'easeInOut' }} /></div>
            <span className={styles.hint}>جاري تجهيز مساحة العمل...</span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
