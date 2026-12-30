import { ImageUp, Sparkles } from 'lucide-react';
import { Button } from '../../common/Button/Button';
import styles from './PhotoSourceStage.module.css';

interface PhotoSourceStageProps {
  dragging: boolean;
  onDragState: (v: boolean) => void;
  onDropFile: (file: File | undefined) => void;
  onPickFile: () => void;
}

export function PhotoSourceStage(p: PhotoSourceStageProps) {
  return (
    <div
      className={`${styles.dropzone} ${p.dragging ? styles.active : ''}`}
      onDragOver={(e) => { e.preventDefault(); p.onDragState(true); }}
      onDragLeave={() => p.onDragState(false)}
      onDrop={(e) => { e.preventDefault(); p.onDragState(false); p.onDropFile(e.dataTransfer.files?.[0]); }}
    >
      <div className={styles.iconBox}><ImageUp size={28} /></div>
      <strong>ارفع صورة حقيقية للوح من جهازك</strong>
      <p>اسحب الصورة وأفلتها هنا أو اضغط للاختيار (JPG / PNG / WEBP) — سيتم قص الحواف وتحسين الإضاءة واستخراج الألوان تلقائياً.</p>
      <div className={styles.badges}><span><Sparkles size={12} /> توازن إضاءة تلقائي</span><span>مقاس موحّد <bdi dir="ltr">720×360</bdi></span></div>
      <Button type="button" onClick={p.onPickFile}><ImageUp size={16} /><span>اختيار صورة من الجهاز</span></Button>
    </div>
  );
}
