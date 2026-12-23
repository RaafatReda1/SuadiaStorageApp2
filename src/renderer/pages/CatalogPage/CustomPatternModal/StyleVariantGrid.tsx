import { useState } from 'react';
import type { ColorSurface, CustomPatternBaseStyle, CustomPatternDef } from '../../../../shared/types/inventory';
import { SlabSvgSurface } from '../../../components/common/SlabSvgSurface/SlabSvgSurface';
import { CUSTOM_BASE_STYLES, CUSTOM_STYLE_CATEGORIES, type CustomStyleCategory } from '../../../utils/patternCatalog';
import styles from './StyleVariantGrid.module.css';

interface StyleVariantGridProps {
  value: CustomPatternBaseStyle;
  onChange: (v: CustomPatternBaseStyle) => void;
  baseHex: string;
  secHex: string;
  accHex: string;
  angleDeg: number;
  density: 1 | 2 | 3;
  intensity: number;
}

export function StyleVariantGrid(p: StyleVariantGridProps) {
  const [cat, setCat] = useState<'all' | CustomStyleCategory>('all');
  const shown = cat === 'all' ? CUSTOM_BASE_STYLES : CUSTOM_BASE_STYLES.filter((s) => s.category === cat);
  return (
    <div className={styles.wrap}>
      <div className={styles.head}>
        <span className={styles.lbl}>اختر الشكل الأساسي للنمط (<span className="num">{shown.length}</span>)</span>
        <div className={styles.cats}>
          {CUSTOM_STYLE_CATEGORIES.map((c) => (
            <button key={c.id} type="button" className={`${styles.catBtn} ${cat === c.id ? styles.catAct : ''}`} onClick={() => setCat(c.id)}>{c.labelAr}</button>
          ))}
        </div>
      </div>
      <div className={styles.grid}>
        {shown.map((s) => {
          const def: CustomPatternDef = { id: s.id, nameAr: s.labelAr, baseStyle: s.id, angleDeg: p.angleDeg, density: p.density, intensity: p.intensity };
          const swatch: ColorSurface = { id: 0, primaryName: s.labelAr, baseHex: p.baseHex, secondaryHex: p.secHex, accentHex: p.accHex, patternType: s.id, variantsJson: JSON.stringify({ customPattern: def }), swatchImagePath: null, createdAt: '' };
          return (
            <button key={s.id} type="button" className={`${styles.tile} ${p.value === s.id ? styles.active : ''}`} onClick={() => p.onChange(s.id)}>
              <div className={styles.swatchWrap}><SlabSvgSurface color={swatch} height={42} /></div>
              <span className={styles.name}>{s.labelAr}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
