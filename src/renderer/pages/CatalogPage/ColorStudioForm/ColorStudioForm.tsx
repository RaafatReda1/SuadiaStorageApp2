import { ImageUp, Save, X } from 'lucide-react';
import type { ColorSurface, CustomPatternDef, PatternType } from '../../../../shared/types/inventory';
import { Button } from '../../../components/common/Button/Button';
import { Input } from '../../../components/common/Input/Input';
import { SlabSvgSurface } from '../../../components/common/SlabSvgSurface/SlabSvgSurface';
import { COLOR_PRESETS, type ColorPreset } from '../../../utils/colorPresets';
import { getPatternLabelAr } from '../../../utils/patternCatalog';
import { ColorTripletPicker } from '../ColorTripletPicker/ColorTripletPicker';
import { PatternVisualPicker } from '../PatternVisualPicker/PatternVisualPicker';
import styles from './ColorStudioForm.module.css';

interface ColorStudioFormProps {
  name: string; pattern: PatternType; customDef: CustomPatternDef | null;
  baseHex: string; secHex: string; accHex: string; imgPath: string | null;
  customPatterns: CustomPatternDef[];
  onName: (v: string) => void; onPattern: (pt: PatternType, def?: CustomPatternDef) => void;
  onBase: (v: string) => void; onSec: (v: string) => void; onAcc: (v: string) => void;
  onPickImage: () => void; onClearImage: () => void; onPreset: (p: ColorPreset) => void;
  onAddPattern: () => void; onSubmit: (e: React.FormEvent) => void;
}

export function ColorStudioForm(p: ColorStudioFormProps) {
  const preview: ColorSurface = { id: 0, primaryName: p.name || 'معاينة الخامة', baseHex: p.baseHex, secondaryHex: p.secHex, accentHex: p.accHex, patternType: p.imgPath ? 'custom_image' : p.pattern, variantsJson: p.customDef ? JSON.stringify({ customPattern: p.customDef }) : null, swatchImagePath: p.imgPath, createdAt: '' };
  return (
    <form className={styles.studio} onSubmit={p.onSubmit}>
      <div className={styles.previewCol}>
        <div className={styles.slabWrap}><SlabSvgSurface color={preview} height={134} /><div className={styles.overlay}><strong>{p.name || 'معاينة حية للوح'}</strong><span>{getPatternLabelAr(preview, p.customPatterns)}</span></div></div>
        <div className={styles.imgRow}>
          <Button type="button" variant="secondary" size="sm" onClick={p.onPickImage}><ImageUp size={14} /><span>{p.imgPath ? 'تغيير / إعادة معالجة العينة' : 'رفع ومعالجة صورة حقيقية'}</span></Button>
          {p.imgPath && <Button type="button" variant="ghost" size="sm" onClick={p.onClearImage}><X size={14} /><span>إزالة</span></Button>}
        </div>
        <div className={styles.presets}>
          <span className={styles.pLbl}>قوالب سريعة:</span>
          {COLOR_PRESETS.slice(0, 6).map((pr) => <button key={pr.name} type="button" className={styles.pChip} onClick={() => p.onPreset(pr)}>{pr.name}</button>)}
        </div>
      </div>
      <div className={styles.ctrlCol}>
        <Input label="اسم اللون / التركيبة *" value={p.name} onChange={(e) => p.onName(e.target.value)} placeholder="مثال: أسود خطي بعروق حمراء" required />
        <ColorTripletPicker baseHex={p.baseHex} secHex={p.secHex} accHex={p.accHex} onBaseChange={p.onBase} onSecChange={p.onSec} onAccChange={p.onAcc} />
        <PatternVisualPicker value={p.pattern} baseHex={p.baseHex} secHex={p.secHex} accHex={p.accHex} customPatterns={p.customPatterns} onChange={p.onPattern} onAddNew={p.onAddPattern} />
        <div className={styles.foot}><Button type="submit"><Save size={15} /><span>حفظ في مكتبة الألوان</span></Button></div>
      </div>
    </form>
  );
}
