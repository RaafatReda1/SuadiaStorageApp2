import { Plus } from 'lucide-react';
import type { ColorSurface, CustomPatternDef, PatternType } from '../../../../shared/types/inventory';
import { SurfaceSwatch } from '../../../components/common/SurfaceSwatch/SurfaceSwatch';
import { BUILTIN_PATTERNS } from '../../../utils/patternCatalog';
import styles from './PatternVisualPicker.module.css';

interface PatternVisualPickerProps {
  value: PatternType;
  baseHex: string;
  secHex: string;
  accHex: string;
  customPatterns: CustomPatternDef[];
  onChange: (patternType: PatternType, customDef?: CustomPatternDef) => void;
  onAddNew: () => void;
}

export function PatternVisualPicker(p: PatternVisualPickerProps) {
  const mkPreview = (patternType: PatternType, def?: CustomPatternDef): ColorSurface => ({
    id: 0, primaryName: '', baseHex: p.baseHex, secondaryHex: p.secHex, accentHex: p.accHex,
    patternType, variantsJson: def ? JSON.stringify({ customPattern: def }) : null, swatchImagePath: null, createdAt: '',
  });
  return (
    <div className={styles.wrap}>
      <span className={styles.heading}>النمط / النقشة (معاينة حية بألوانك المختارة)</span>
      <div className={styles.grid}>
        {BUILTIN_PATTERNS.map((bp) => (
          <button key={bp.id} type="button" className={`${styles.card} ${p.value === bp.id ? styles.active : ''}`} onClick={() => p.onChange(bp.id)} title={bp.hintAr}>
            <SurfaceSwatch color={mkPreview(bp.id)} height={34} />
            <span className={styles.lbl}>{bp.labelAr}</span>
          </button>
        ))}
        {p.customPatterns.map((cp) => (
          <button key={cp.id} type="button" className={`${styles.card} ${p.value === cp.id ? styles.active : ''}`} onClick={() => p.onChange(cp.id, cp)}>
            <SurfaceSwatch color={mkPreview(cp.id, cp)} height={34} />
            <span className={styles.lbl}>{cp.nameAr}</span>
          </button>
        ))}
        <button type="button" className={styles.addCard} onClick={p.onAddNew}>
          <Plus size={18} /><span>نمط جديد</span>
        </button>
      </div>
    </div>
  );
}
