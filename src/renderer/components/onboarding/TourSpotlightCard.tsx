import type { CSSProperties } from 'react';
import { ArrowLeft, ArrowRight, Grid2x2, Lightbulb, X } from 'lucide-react';
import { Button } from '../common/Button/Button';
import type { TourChapter, TourChapterId, TourStep } from './tourSteps';
import styles from './TourSpotlightCard.module.css';

interface TourSpotlightCardProps {
  step: TourStep; index: number; total: number; style: CSSProperties;
  chapters: TourChapter[]; onSelectChapter: (id: TourChapterId) => void;
  onPrev: () => void; onNext: () => void; onMenu: () => void; onClose: () => void;
}

export function TourSpotlightCard(p: TourSpotlightCardProps) {
  const { step, index, total } = p;
  const pct = total > 0 ? Math.round(((index + 1) / total) * 100) : 0;
  const isLast = index >= total - 1;
  return (
    <div className={styles.card} style={p.style} role="dialog" aria-label={step.title}>
      <div className={styles.top}>
        <div className={styles.pills}>
          <span className={step.phase === 'intro' ? styles.pIntro : styles.pTab}>{step.phase === 'intro' ? 'جولة التطبيق' : step.chapterLabel}</span>
          <span className={styles.counter}><span className="num">{index + 1} / {total}</span></span>
        </div>
        <button type="button" className={styles.close} onClick={p.onClose} aria-label="إغلاق الدليل"><X size={16} /></button>
      </div>
      <div className={styles.bar}><span style={{ width: `${pct}%` }} /></div>
      <div className={styles.body}>
        <h3 className={styles.title}>{step.title}</h3>
        <p className={styles.desc}>{step.desc}</p>
        <div className={styles.howBox}>
          <span className={styles.howLbl}>كيف تستخدم هذا الجزء:</span>
          <ul className={styles.list}>{step.howTo.map((line, i) => <li key={i}><b>{i + 1}</b><span>{line}</span></li>)}</ul>
        </div>
        {step.tip && <div className={styles.tip}><Lightbulb size={14} /><span>{step.tip}</span></div>}
      </div>
      <div className={styles.jumpRow}>
        <select className={styles.select} value={step.chapterId} onChange={(e) => p.onSelectChapter(e.target.value as TourChapterId)} aria-label="الانتقال إلى قسم آخر">
          {p.chapters.map((ch) => <option key={ch.id} value={ch.id}>قسم: {ch.label}</option>)}
        </select>
        <button type="button" className={styles.menuBtn} onClick={p.onMenu} title="العودة لقائمة الدليل"><Grid2x2 size={14} /></button>
      </div>
      <div className={styles.foot}>
        <Button variant="ghost" size="sm" disabled={index === 0} onClick={p.onPrev}><ArrowRight size={14} /><span>السابق</span></Button>
        <Button size="sm" onClick={p.onNext}><span>{isLast ? 'إنهاء الجولة' : 'التالي'}</span>{!isLast && <ArrowLeft size={14} />}</Button>
      </div>
    </div>
  );
}
