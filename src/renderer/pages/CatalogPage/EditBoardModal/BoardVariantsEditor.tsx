import { useMemo, useState } from 'react';
import { Plus, Search } from 'lucide-react';
import type { ColorSurface } from '../../../../shared/types/inventory';
import { BoardPhotoStudioModal, type BoardPhotoStudioResult } from '../../../components/modals/BoardPhotoStudioModal/BoardPhotoStudioModal';
import { fuzzyMatchArabic } from '../../../utils/normalizeArabic';
import { BoardVariantRow } from './BoardVariantRow';
import styles from './BoardVariantsEditor.module.css';

export interface BoardVariantDraft {
  key: string; id?: number; variantName: string; colorId?: number | null;
  baseHex: string; totalMeters: string; reorderMeters: string;
}

interface BoardVariantsEditorProps {
  rows: BoardVariantDraft[]; colors: ColorSurface[]; onColorCreated?: (c: ColorSurface, prevColorId?: number | null) => void;
  onAdd: () => void; onUpdate: (key: string, patch: Partial<BoardVariantDraft>) => void; onRemove: (key: string) => void;
}

export function BoardVariantsEditor({ rows, colors, onColorCreated, onAdd, onUpdate, onRemove }: BoardVariantsEditorProps) {
  const [q, setQ] = useState(''); const [photoRow, setPhotoRow] = useState<BoardVariantDraft | null>(null);
  const filtered = useMemo(() => rows.filter((r) => fuzzyMatchArabic(q, r.variantName)), [q, rows]);
  const totalM = rows.reduce((s, r) => s + (Number(r.totalMeters) || 0), 0);
  const lowCount = rows.filter((r) => r.variantName.trim() && (Number(r.totalMeters) || 0) <= (Number(r.reorderMeters) || 0)).length;
  const applyPhoto = async (res: BoardPhotoStudioResult) => {
    if (!photoRow) return;
    const prevId = photoRow.colorId ?? null;
    const created = await window.sdnApi.inventory.createColor({ primaryName: photoRow.variantName.trim() || res.colorName, patternType: 'custom_image', baseHex: res.baseHex, secondaryHex: res.secondaryHex, accentHex: res.baseHex, swatchImageSourcePath: res.swatchUrl });
    onUpdate(photoRow.key, { colorId: created.id, variantName: photoRow.variantName.trim() || created.primaryName, baseHex: created.baseHex });
    onColorCreated?.(created, prevId);
  };
  return (
    <div className={styles.wrap}>
      <div className={styles.head}>
        <div><strong>الألوان، الرصيد الابتدائي، وحد إعادة الطلب (متر)</strong><span className={styles.sum}><span className="num">{rows.length}</span> لون • <span className="num">{Number(totalM.toFixed(2))}</span> م</span>{lowCount > 0 && <span className={styles.lowTag}><span className="num">{lowCount}</span> منخفض</span>}</div>
        <button type="button" className={styles.addBtn} onClick={onAdd}><Plus size={13} /><span>إضافة لون</span></button>
      </div>
      {rows.length > 5 && <div className={styles.searchWrap}><Search size={12} className={styles.sIc} /><input className={styles.search} value={q} onChange={(e) => setQ(e.target.value)} placeholder="تصفية الألوان أو الأكواد..." /></div>}
      <div className={styles.colsHead}><span /><span /><span className={styles.cLbl}>اسم اللون / الكود</span><span className={styles.cLbl}>الرصيد (م)</span><span className={styles.cLbl}>حد الطلب (م)</span><span /></div>
      <datalist id="sdn-board-var-colors">{colors.map((c) => <option key={c.id} value={c.primaryName} />)}</datalist>
      <div className={styles.list}>{filtered.map((r) => <BoardVariantRow key={r.key} row={r} colors={colors} swatchUrl={colors.find((c) => c.id === r.colorId)?.swatchImagePath} onUpdate={onUpdate} onOpenPhoto={() => setPhotoRow(r)} onRemove={onRemove} />)}</div>
      <BoardPhotoStudioModal open={Boolean(photoRow)} initialName={photoRow?.variantName ?? ''} showNameInput={!photoRow?.variantName.trim()} onClose={() => setPhotoRow(null)} onConfirm={applyPhoto} />
    </div>
  );
}
