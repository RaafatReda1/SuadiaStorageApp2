import { ImagePlus, Trash2 } from 'lucide-react';
import type { ColorSurface } from '../../../../shared/types/inventory';
import type { BoardVariantDraft } from './BoardVariantsEditor';
import styles from './BoardVariantsEditor.module.css';

interface BoardVariantRowProps {
  row: BoardVariantDraft; colors: ColorSurface[]; swatchUrl?: string | null;
  onUpdate: (key: string, patch: Partial<BoardVariantDraft>) => void;
  onOpenPhoto: () => void; onRemove: (key: string) => void;
}

export function BoardVariantRow({ row: r, colors, swatchUrl, onUpdate, onOpenPhoto, onRemove }: BoardVariantRowProps) {
  const isLow = (Number(r.totalMeters) || 0) <= (Number(r.reorderMeters) || 0);
  return (
    <div className={`${styles.row} ${isLow ? styles.rowLow : ''}`}>
      {swatchUrl ? (
        <button type="button" className={styles.imgSwatch} style={{ backgroundImage: `url("${swatchUrl}")` }} onClick={onOpenPhoto} title="تعديل صورة اللون" />
      ) : (
        <input type="color" className={styles.swatch} value={r.baseHex} onChange={(e) => onUpdate(r.key, { baseHex: e.target.value })} title="لون العرض" />
      )}
      <button type="button" className={styles.camBtn} onClick={onOpenPhoto} title="رفع ومعالجة صورة حقيقية لهذا اللون"><ImagePlus size={13} /></button>
      <input className={styles.nameIn} list="sdn-board-var-colors" value={r.variantName} onChange={(e) => { const val = e.target.value; const m = colors.find((c) => c.primaryName === val); onUpdate(r.key, { variantName: val, colorId: m?.id ?? null, baseHex: m?.baseHex ?? r.baseHex }); }} placeholder="اسم اللون (مثل Dove)" />
      <input className={styles.mIn} type="number" step="0.01" min="0" value={r.totalMeters} onChange={(e) => onUpdate(r.key, { totalMeters: e.target.value })} title="الرصيد بالمتر" />
      <input className={styles.mIn} type="number" step="0.5" min="0" value={r.reorderMeters} onChange={(e) => onUpdate(r.key, { reorderMeters: e.target.value })} title="حد إعادة الطلب لهذا اللون بالمتر" />
      <button type="button" className={styles.delBtn} onClick={() => onRemove(r.key)} title="إزالة اللون"><Trash2 size={13} /></button>
    </div>
  );
}
