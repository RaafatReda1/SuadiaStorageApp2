import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { Wallet } from 'lucide-react';
import { formatCompactCurrency } from '../../../utils/formatCompactCurrency';
import { formatCurrency } from '../../../utils/formatCurrency';
import styles from './HeroValueCard.module.css';

interface HeroValueCardProps {
  value: number;
  wholeBoards: number;
  partialPieces: number;
  skuCount: number;
}

export function HeroValueCard({ value, wholeBoards, partialPieces, skuCount }: HeroValueCardProps) {
  const numRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = numRef.current;
    if (!el) return;
    const obj = { n: 0 };
    const t = gsap.to(obj, { n: value, duration: 0.9, ease: 'power3.out', onUpdate: () => { el.textContent = formatCompactCurrency(obj.n); } });
    return () => { t.kill(); };
  }, [value]);

  return (
    <div className={styles.hero} title={formatCurrency(value)}>
      <div className={styles.top}>
        <span className={styles.label}>القيمة الإجمالية للمخزون</span>
        <span className={styles.icon}><Wallet size={20} /></span>
      </div>
      <span ref={numRef} className={`${styles.val} num`}>{formatCompactCurrency(value)}</span>
      <div className={styles.chips}>
        <span className={styles.chip}>{wholeBoards} لوح كامل</span>
        <span className={styles.chip}>{partialPieces} باقي مقصوص</span>
        <span className={styles.chip}>{skuCount} صنف مسجل</span>
      </div>
    </div>
  );
}
