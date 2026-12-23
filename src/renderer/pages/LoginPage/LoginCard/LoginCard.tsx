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
      className={styles.wrap}
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={motionTokens.spring.gentle}
    >
      <div className={styles.mobileLogo}><SdnLogo size="md" /></div>
      <div className={styles.head}>
        <h1 className={styles.title}>تسجيل الدخول</h1>
        <p className={styles.sub}>أدخل بيانات حسابك للمتابعة</p>
      </div>
      <LoginForm {...props} />
      <QuickRoleHint onPick={props.onQuickFill} />
    </motion.div>
  );
}
