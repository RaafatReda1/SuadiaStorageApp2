import { Ruler } from 'lucide-react';
import { Input } from '../../../components/common/Input/Input';
import styles from './BoardSpecsSection.module.css';

interface BoardSpecsSectionProps {
  lengthCm: string; setLengthCm: (v: string) => void;
  widthCm: string; setWidthCm: (v: string) => void;
  thicknessCm: string; setThicknessCm: (v: string) => void;
  reorderLevel: string; setReorderLevel: (v: string) => void;
}

export function BoardSpecsSection(p: BoardSpecsSectionProps) {
  return (
    <section className={styles.section}>
      <div className={styles.head}><Ruler size={14} /><strong>مواصفات اللوح الاختيارية وحد إعادة الطلب</strong></div>
      <div className={styles.row4}>
        <Input label="طول اللوح (سم) (اختياري)" type="number" step="1" min="0" value={p.lengthCm} onChange={(e) => p.setLengthCm(e.target.value)} placeholder="360 (اختياري)" />
        <Input label="العرض (سم) (اختياري)" type="number" step="0.5" min="0" value={p.widthCm} onChange={(e) => p.setWidthCm(e.target.value)} placeholder="76 (اختياري)" />
        <Input label="السُمك (سم)" type="number" step="0.1" min="0" value={p.thicknessCm} onChange={(e) => p.setThicknessCm(e.target.value)} placeholder="1.2" />
        <Input label="حد إعادة الطلب (متر)" type="number" step="0.5" min="0" value={p.reorderLevel} onChange={(e) => p.setReorderLevel(e.target.value)} />
      </div>
    </section>
  );
}
