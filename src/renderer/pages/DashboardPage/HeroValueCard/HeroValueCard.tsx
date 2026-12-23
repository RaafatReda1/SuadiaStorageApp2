import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { Wallet } from 'lucide-react';
import { InfoTooltip } from '../../../components/common/InfoTooltip/InfoTooltip';
import { CARD_HELP } from '../../../utils/dashboardHelpTexts';
import { formatCompactCurrency } from '../../../utils/formatCompactCurrency';
import { formatCurrency } from '../../../utils/formatCurrency';
import styles from './HeroValueCard.module.css';

interface HeroValueCardProps {
  value: number; sellingValue: number; predictedProfit: number; predictedMarginPct: number;
  wholeBoards: number; partialPieces: number; skuCount: number;
}

export function HeroValueCard(p: HeroValueCardProps) {
  const numRef = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = numRef.current;
    if (!el) return;
    const obj = { n: 0 };
    const t = gsap.to(obj, { n: p.value, duration: 0.9, ease: 'power3.out', onUpdate: () => { el.textContent = formatCompactCurrency(obj.n); } });
    return () => { t.kill(); };
  }, [p.value]);

  const isNeg = p.predictedProfit < 0;
  return (
    <div className={styles.hero}>
      <div className={styles.top}>
        <div className={styles.titleWrap}><span className={styles.label}>القيمة الإجمالية للمخزون (بالتكلفة)</span><InfoTooltip {...CARD_HELP.heroValue} light /></div>
        <div className={styles.topEnd}><span className={styles.liveTag}><i className={styles.dot} />تقييم المخزون الحي</span><span className={styles.icon}><Wallet size={19} /></span></div>
      </div>
      <span ref={numRef} className={`${styles.val} num`} title={formatCurrency(p.value)}>{formatCompactCurrency(p.value)}</span>
      <div className={styles.subGrid}>
        <div className={styles.subCard} title={formatCurrency(p.sellingValue)}>
          <span className={styles.subLbl}>القيمة البيعية المتوقعة</span>
          <strong className={`${styles.subVal} ${styles.sell} num`}>{formatCompactCurrency(p.sellingValue)}</strong>
        </div>
        <div className={`${styles.subCard} ${isNeg ? styles.subErr : styles.subOk}`} title={formatCurrency(p.predictedProfit)}>
          <div className={styles.subHead}><span className={styles.subLbl}>الربح المتوقع</span><span className={`${styles.margin} num`}>{p.predictedMarginPct}%</span></div>
          <strong className={`${styles.subVal} ${isNeg ? styles.err : styles.ok} num`}>{formatCompactCurrency(p.predictedProfit)}</strong>
        </div>
      </div>
      <div className={styles.chips}><span className={styles.chip}>{p.wholeBoards} لوح كامل</span><span className={styles.chip}>{p.partialPieces} باقي مقصوص</span><span className={styles.chip}>{p.skuCount} صنف مسجل</span></div>
    </div>
  );
}
