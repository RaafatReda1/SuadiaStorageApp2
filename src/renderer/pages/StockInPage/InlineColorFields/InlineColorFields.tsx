import type { ColorSurface, PatternType } from '../../../../shared/types/inventory';
import { Input } from '../../../components/common/Input/Input';
import { Select } from '../../../components/common/Select/Select';
import { SlabSvgSurface } from '../../../components/common/SlabSvgSurface/SlabSvgSurface';
import { COLOR_PRESETS } from '../../../utils/colorPresets';
import styles from './ColorStudioPicker.module.css';

interface ColorStudioPickerProps {
  colorName: string; setColorName: (v: string) => void;
  baseHex: string; setBaseHex: (v: string) => void;
  secondaryHex: string; setSecondaryHex: (v: string) => void;
  accentHex: string; setAccentHex: (v: string) => void;
  patternType: PatternType; setPatternType: (v: PatternType) => void;
}

export function ColorStudioPicker(p: ColorStudioPickerProps) {
  const preview: ColorSurface = {
    id: 0, primaryName: p.colorName, baseHex: p.baseHex, secondaryHex: p.secondaryHex,
    accentHex: p.accentHex, patternType: p.patternType, variantsJson: null, swatchImagePath: null, createdAt: '',
  };
  return (
    <div className={styles.box}>
      <div className={styles.head}>
        <span className={styles.title}>استوديو اللون والملمس</span>
        <div className={styles.presets}>
          {COLOR_PRESETS.slice(0, 6).map((pr) => (
            <button key={pr.name} type="button" className={styles.preset} title={pr.name} style={{ background: pr.baseHex, borderColor: pr.accentHex }} onClick={() => { p.setColorName(pr.name); p.setPatternType(pr.patternType); p.setBaseHex(pr.baseHex); p.setSecondaryHex(pr.secondaryHex); p.setAccentHex(pr.accentHex); }} />
          ))}
        </div>
      </div>
      <div className={styles.row}>
        <Input label="وصف اللون / التركيبة" value={p.colorName} onChange={(e) => p.setColorName(e.target.value)} placeholder="أسود خطي بعروق حمراء" />
        <Select label="نمط السطح" value={p.patternType} onChange={(e) => p.setPatternType(e.target.value as PatternType)}>
          <option value="solid">سادة</option><option value="linear_grain">خطوط خشبية / خطي</option><option value="light_veins">عروق خفيفة</option><option value="bold_veins">عروق بارزة</option><option value="speckled_mosaic">حبيبي / موزاييك</option><option value="quartz">كوارتز</option><option value="dual_core">لون مزدوج (قلب مختلف)</option>
        </Select>
        <div className={styles.swatches}>
          <label className={styles.dot}><input type="color" value={p.baseHex} onChange={(e) => p.setBaseHex(e.target.value)} /><span>أساسي</span></label>
          <label className={styles.dot}><input type="color" value={p.secondaryHex} onChange={(e) => p.setSecondaryHex(e.target.value)} /><span>ثانوي</span></label>
          <label className={styles.dot}><input type="color" value={p.accentHex} onChange={(e) => p.setAccentHex(e.target.value)} /><span>إضافي</span></label>
        </div>
      </div>
      <SlabSvgSurface color={preview} height={64} />
    </div>
  );
}
