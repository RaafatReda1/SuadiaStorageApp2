import { useMemo, useState } from 'react';
import { Search, Sparkles, X } from 'lucide-react';
import type { BoardWithStock } from '../../../../shared/types/inventory';
import type { DashboardSummary, InquiryFilter } from '../../../../shared/types/reports';
import { answerArabicInquiry } from '../../../utils/answerArabicInquiry';
import { LiveAnswerCard } from './LiveAnswerCard/LiveAnswerCard';
import styles from './ArabicInquiryBar.module.css';

const QUESTIONS = [
  'كم المتبقي طولاً ومساحة؟',
  'كم الأرباح والإيرادات؟',
  'ما أكثر صنف مبيعاً؟',
  'من أكبر عميل / مشروع؟',
  'كم لوح متوفر أكبر من 2 متر؟',
  'هل يوجد بواقي مقصوصة؟',
];

interface ArabicInquiryBarProps {
  boards: BoardWithStock[];
  summary: DashboardSummary;
  onSearch: (f: InquiryFilter) => void;
  onInspectBoard: (b: BoardWithStock) => void;
  onInspectOp?: (op: import('../../../../shared/types/movements').OperationTarget) => void;
}

export function ArabicInquiryBar({ boards, summary, onSearch, onInspectBoard, onInspectOp }: ArabicInquiryBarProps) {
  const [text, setText] = useState('');
  const answer = useMemo(() => answerArabicInquiry(text, boards, summary), [text, boards, summary]);

  return (
    <div className={styles.wrap}>
      <div className={styles.head}>
        <Sparkles size={15} className={styles.sp} />
        <strong>مساعد الاستعلام الفوري</strong>
        <span className={styles.hint}>— اسأل عن الأرباح، المبيعات، العملاء، المقاسات، أو الألوان</span>
      </div>
      <div className={styles.bar}>
        <Search size={18} className={styles.icon} />
        <input className={styles.input} value={text} onChange={(e) => setText(e.target.value)} placeholder="اكتب سؤالك هنا أو اختر أحد الأسئلة الجاهزة بالأسفل..." />
        {text && <button type="button" className={styles.clr} onClick={() => setText('')} aria-label="مسح"><X size={16} /></button>}
      </div>
      <div className={styles.chips}>
        {QUESTIONS.map((q) => (
          <button key={q} type="button" className={`${styles.chip} ${text === q ? styles.on : ''}`} onClick={() => setText(q)}>{q}</button>
        ))}
      </div>
      {text.trim() && <LiveAnswerCard answer={answer} onClear={() => setText('')} onOpenExplorer={onSearch} onInspectBoard={onInspectBoard} onInspectOp={onInspectOp} />}
    </div>
  );
}
