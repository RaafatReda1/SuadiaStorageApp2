import { useEffect, useRef, type ReactNode } from 'react';
import gsap from 'gsap';
import { InfoTooltip } from '../../../components/common/InfoTooltip/InfoTooltip';
import type { HelpInfo } from '../../../utils/dashboardHelpTexts';
import { formatCompactNumber } from '../../../utils/formatCompactNumber';
import styles from './KpiCard.module.css';

interface KpiCardProps {
  label: string; value: number; icon: ReactNode; help: HelpInfo;
  hint?: string; statusTag?: string; accent?: 'lime' | 'ok' | 'warn' | 'err' | 'info'; onClick?: () => void;
}

export function KpiCard({ label, value, icon, help, hint, statusTag, accent = 'ok', onClick }: KpiCardProps) {
  const numRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = numRef.current;
    if (!el) return;
    const obj = { n: 0 };
    const t = gsap.to(obj, { n: value, duration: 0.75, ease: 'power2.out', onUpdate: () => { el.textContent = formatCompactNumber(Math.round(obj.n)); } });
    return () => { t.kill(); };
  }, [value]);

  const onKey = (e: React.KeyboardEvent) => { if ((e.key === 'Enter' || e.key === ' ') && onClick) { e.preventDefault(); onClick(); } };
  return (
    <div role="button" tabIndex={0} className={`${styles.card} ${styles[accent]}`} onClick={onClick} onKeyDown={onKey} title={String(value)}>
      <div className={styles.top}>
        <div className={styles.labelRow}><span className={styles.label}>{label}</span><InfoTooltip {...help} /></div>
        <span className={styles.ic}>{icon}</span>
      </div>
      <div className={styles.mid}>
        <span ref={numRef} className={`${styles.val} num`}>{formatCompactNumber(value)}</span>
        {statusTag && <span className={styles.tag}>{statusTag}</span>}
      </div>
      {hint && <span className={styles.hint}>{hint}</span>}
    </div>
  );
}
