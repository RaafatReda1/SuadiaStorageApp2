import { useEffect, useRef, type ReactNode } from 'react';
import gsap from 'gsap';
import { formatCompactNumber } from '../../../utils/formatCompactNumber';
import styles from './KpiCard.module.css';

interface KpiCardProps {
  label: string; value: number; icon: ReactNode; hint?: string;
  accent?: 'lime' | 'ok' | 'warn' | 'info'; onClick?: () => void;
}

export function KpiCard({ label, value, icon, hint, accent = 'ok', onClick }: KpiCardProps) {
  const numRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = numRef.current;
    if (!el) return;
    const obj = { n: 0 };
    const t = gsap.to(obj, { n: value, duration: 0.75, ease: 'power2.out', onUpdate: () => { el.textContent = formatCompactNumber(Math.round(obj.n)); } });
    return () => { t.kill(); };
  }, [value]);

  return (
    <button type="button" className={`${styles.card} ${styles[accent]}`} onClick={onClick} title={String(value)}>
      <div className={styles.top}><span className={styles.label}>{label}</span><span className={styles.ic}>{icon}</span></div>
      <span ref={numRef} className={`${styles.val} num`}>{formatCompactNumber(value)}</span>
      {hint && <span className={styles.hint}>{hint}</span>}
    </button>
  );
}
