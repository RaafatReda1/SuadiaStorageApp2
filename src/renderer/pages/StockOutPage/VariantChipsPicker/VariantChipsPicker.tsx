import type { BoardVariantStock } from '../../../../shared/types/inventory';
import styles from './VariantChipsPicker.module.css';

interface VariantChipsPickerProps {
  variants: BoardVariantStock[];
  value: string;
  onChange: (id: string) => void;
}

export function VariantChipsPicker({ variants, value, onChange }: VariantChipsPickerProps) {
  if (variants.length === 0) return null;
  return (
    <div className={styles.wrap}>
      <span className={styles.lbl}>اختر اللون / المتغير *</span>
      <div className={styles.row}>
        {variants.map((v) => {
          const active = String(v.id) === value;
          return (
            <button key={v.id} type="button" className={`${styles.chip} ${active ? styles.act : ''} ${v.totalMeters <= 0 ? styles.empty : ''}`} onClick={() => onChange(String(v.id))}>
              <i className={styles.dot} style={{ background: v.color?.baseHex ?? '#94a3b8' }} />
              <strong>{v.variantName}</strong>
              <span className={`${styles.mBadge} num`}>{v.totalMeters} م</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
