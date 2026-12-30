import { useState } from 'react';
import { ImagePlus, Plus, Trash2 } from 'lucide-react';
import type { BoardVariantStock, PatternType } from '../../../../shared/types/inventory';
import { BoardPhotoStudioModal } from '../../../components/modals/BoardPhotoStudioModal/BoardPhotoStudioModal';
import type { StockInVariantDraft } from '../../../hooks/useStockInForm';
import { toLatinDigits } from '../../../utils/toLatinDigits';
import styles from './VariantStockInList.module.css';

interface VariantStockInListProps {
  boardLengthCm: number; existingVariants: BoardVariantStock[]; rows: StockInVariantDraft[];
  inputUnit: 'boards' | 'meters'; patternType: PatternType; onUnitChange: (u: 'boards' | 'meters') => void;
  onPatternChange: (p: PatternType) => void; onAdd: (name?: string, hex?: string, existingId?: number | null) => void;
  onUpdate: (key: string, patch: Partial<StockInVariantDraft>) => void; onRemove: (key: string) => void;
}
const QUICK_COLS = [['أحمر', '#c53030'], ['أزرق', '#2b6cb0'], ['أبيض', '#f1f2ee'], ['أسود', '#1c1e21'], ['بيج', '#e7dcc8'], ['خشبي', '#b88b58']] as const;

export function VariantStockInList(p: VariantStockInListProps) {
  const [photoRow, setPhotoRow] = useState<StockInVariantDraft | null>(null);
  const boardM = Math.max(0.1, p.boardLengthCm / 100);
  const totalMeters = p.rows.reduce((s, r) => { const val = Number(toLatinDigits(r.amount)) || 0; return s + (p.inputUnit === 'meters' ? val : val * boardM); }, 0);
  return (
    <div className={styles.box}>
      <div className={styles.top}>
        <div className={styles.titleBlock}><strong>الألوان / المتغيرات والكميات</strong><span>طول اللوح: <strong className="num">{boardM} م</strong> • الإجمالي المضاف: <strong className={`${styles.limeTxt} num`}>{totalMeters.toFixed(2)} م</strong></span></div>
        <div className={styles.tools}>
          <div className={styles.seg}><button type="button" className={p.inputUnit === 'meters' ? styles.act : ''} onClick={() => p.onUnitChange('meters')}>بالأمتار</button><button type="button" className={p.inputUnit === 'boards' ? styles.act : ''} onClick={() => p.onUnitChange('boards')}>بالألواح</button></div>
          <select className={styles.patSel} value={p.patternType} onChange={(e) => p.onPatternChange(e.target.value as PatternType)} title="نمط السطح"><option value="solid">سادة</option><option value="linear_grain">خطوط خشبية</option><option value="light_veins">عروق خفيفة</option><option value="bold_veins">عروق بارزة</option><option value="quartz">كوارتز</option></select>
        </div>
      </div>
      {p.existingVariants.length > 0 && <div className={styles.exChips}><span>الألوان المتوفرة:</span>{p.existingVariants.map((v) => <button key={v.id} type="button" className={styles.exBtn} onClick={() => { if (!p.rows.some((r) => r.existingVariantId === v.id)) p.onAdd(v.variantName, v.color?.baseHex ?? '#868c91', v.id); }}><i style={{ background: v.color?.baseHex ?? '#868c91' }} /><span>{v.variantName}</span><small className="num">{v.totalMeters} م</small></button>)}</div>}
      <div className={styles.rows}>
        {p.rows.map((r) => {
          const eqM = p.inputUnit === 'meters' ? Number(toLatinDigits(r.amount)) || 0 : Number(((Number(toLatinDigits(r.amount)) || 0) * boardM).toFixed(2));
          return (
            <div key={r.key} className={styles.row}>
              {r.swatchUrl ? <button type="button" className={styles.imgSw} style={{ backgroundImage: `url("${r.swatchUrl}")` }} onClick={() => setPhotoRow(r)} title="تعديل صورة اللون" /> : <input type="color" className={styles.cPick} value={r.baseHex} onChange={(e) => p.onUpdate(r.key, { baseHex: e.target.value })} title="لون التمييز" />}
              <button type="button" className={styles.camBtn} onClick={() => setPhotoRow(r)} title="رفع ومعالجة صورة حقيقية للون"><ImagePlus size={14} /></button>
              <input className={styles.inp} value={r.variantName} onChange={(e) => p.onUpdate(r.key, { variantName: e.target.value, existingVariantId: null })} placeholder="اسم اللون * (أحمر، أزرق...)" required />
              <div className={styles.presets}>{QUICK_COLS.map(([lbl, hex]) => <button key={lbl} type="button" className={styles.dot} style={{ background: hex }} title={lbl} onClick={() => p.onUpdate(r.key, { variantName: lbl, baseHex: hex, swatchUrl: null, existingVariantId: null })} />)}</div>
              <div className={styles.amtWrap}><input className={styles.amtInp} type="number" step="0.1" min="0.1" value={r.amount} onChange={(e) => p.onUpdate(r.key, { amount: e.target.value })} required /><span className={styles.unitLbl}>{p.inputUnit === 'boards' ? `لوح = ${eqM} م` : 'متر'}</span></div>
              {p.rows.length > 1 && <button type="button" className={styles.delBtn} onClick={() => p.onRemove(r.key)} title="حذف"><Trash2 size={14} /></button>}
            </div>
          );
        })}
      </div>
      <button type="button" className={styles.addBtn} onClick={() => p.onAdd('لون إضافي', '#2b6cb0', null)}><Plus size={14} /><span>إضافة لون / متغير آخر في نفس التوريد</span></button>
      <BoardPhotoStudioModal open={Boolean(photoRow)} initialName={photoRow?.variantName ?? ''} showNameInput={!photoRow?.variantName.trim()} onClose={() => setPhotoRow(null)} onConfirm={(res) => { if (photoRow) p.onUpdate(photoRow.key, { baseHex: res.baseHex, secondaryHex: res.secondaryHex, swatchUrl: res.swatchUrl, variantName: photoRow.variantName.trim() || res.colorName }); }} />
    </div>
  );
}
