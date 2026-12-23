import { motion } from 'framer-motion';
import { SdnLogo } from '../../../components/common/SdnLogo/SdnLogo';
import { motionTokens } from '../../../utils/motionTokens';
import { LoginForm } from '../LoginForm/LoginForm';
import { QuickRoleHint } from '../QuickRoleHint/QuickRoleHint';
import styles from './LoginCard.module.css';

interface LoginCardProps {
  username: string; password: string; busy: boolean; error: string | null;
  onUsername: (v: string) => void; onPassword: (v: string) => void;
  onSubmit: (e: React.FormEvent) => void; onQuickFill: (u: string, p: string) => void;
}

export function LoginCard(props: LoginCardProps) {
  return (
    <motion.div
      className={styles.card}
      initial={{ opacity: 0, y: 18, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={motionTokens.spring.gentle}
    >
      <div className={styles.accent} />
      <div className={styles.head}>
        <SdnLogo size="lg" />
        <p className={styles.sub}>نظام إدارة مخزون ألواح الرخام والخشب</p>
      </div>
      <LoginForm {...props} />
      <QuickRoleHint onPick={props.onQuickFill} />
    </motion.div>
  );
}
