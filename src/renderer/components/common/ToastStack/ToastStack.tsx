import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import type { ToastItem } from '../../../hooks/useToast';
import { motionTokens } from '../../../utils/motionTokens';
import styles from './ToastStack.module.css';

interface ToastStackProps {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}

export function ToastStack({ toasts, onDismiss }: ToastStackProps) {
  const Icon = (tone: ToastItem['tone']) =>
    tone === 'err' ? AlertCircle : tone === 'info' ? Info : CheckCircle2;
  return (
    <div className={styles.stack}>
      <AnimatePresence mode="sync">
        {toasts.map((t) => {
          const Ic = Icon(t.tone);
          return (
            <motion.div
              key={t.id} layout className={`${styles.toast} ${styles[t.tone]}`}
              initial={{ opacity: 0, x: -24, scale: 0.96 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: -24, scale: 0.96 }}
              transition={motionTokens.spring.snappy}
            >
              <Ic size={19} className={styles.ic} />
              <div className={styles.body}>
                <strong className={styles.msg}>{t.message}</strong>
                {t.subtitle && <span className={styles.sub} dir="ltr">{t.subtitle}</span>}
                {(t.actionLabel || t.secondaryLabel) && (
                  <div className={styles.actions}>
                    {t.actionLabel && <button className={styles.actBtn} onClick={() => { t.onAction?.(); onDismiss(t.id); }}>{t.actionLabel}</button>}
                    {t.secondaryLabel && <button className={styles.secBtn} onClick={() => { t.onSecondary?.(); onDismiss(t.id); }}>{t.secondaryLabel}</button>}
                  </div>
                )}
              </div>
              <button className={styles.close} onClick={() => onDismiss(t.id)} aria-label="إغلاق"><X size={15} /></button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
