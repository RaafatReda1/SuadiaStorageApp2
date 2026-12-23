import { useState } from 'react';
import { Pipette } from 'lucide-react';
import { QUICK_SWATCH_COLORS } from '../../../utils/patternCatalog';
import styles from './ColorTripletPicker.module.css';

interface ColorTripletPickerProps {
  baseHex: string; secHex: string; accHex: string;
  onBaseChange: (v: string) => void; onSecChange: (v: string) => void; onAccChange: (v: string) => void;
}

type Slot = 'base' | 'sec' | 'acc';

export function ColorTripletPicker({ baseHex, secHex, accHex, onBaseChange, onSecChange, onAccChange }: ColorTripletPickerProps) {
  const [slot, setSlot] = useState<Slot>('base');
  const slots: Array<{ id: Slot; label: string; hex: string; set: (v: string) => void }> = [
    { id: 'base', label: 'الأساسي (الخلفية)', hex: baseHex, set: onBaseChange },
    { id: 'sec', label: 'العروق / الثانوي', hex: secHex, set: onSecChange },
    { id: 'acc', label: 'الإبراز / الحبيبات', hex: accHex, set: onAccChange },
  ];
  const current = slots.find((s) => s.id === slot) ?? slots[0];
  return (
    <div className={styles.wrap}>
      <span className={styles.heading}>اختر الألوان (اضغط على خانة اللون ثم اختر درجة جاهزة أو مخصصة)</span>
      <div className={styles.slots}>
        {slots.map((s) => (
          <button key={s.id} type="button" className={`${styles.slot} ${slot === s.id ? styles.active : ''}`} onClick={() => setSlot(s.id)}>
            <span className={styles.dot} style={{ background: s.hex }} />
            <div className={styles.meta}><strong>{s.label}</strong><code dir="ltr">{s.hex.toUpperCase()}</code></div>
          </button>
        ))}
      </div>
      <div className={styles.palette}>
        {QUICK_SWATCH_COLORS.map((hex) => (
          <button key={hex} type="button" className={`${styles.chip} ${current.hex.toLowerCase() === hex.toLowerCase() ? styles.chipActive : ''}`} style={{ background: hex }} onClick={() => current.set(hex)} title={hex} aria-label={hex} />
        ))}
        <label className={styles.wheel} title="اختر لوناً مخصصاً">
          <Pipette size={14} /><span>لون مخصص</span>
          <input type="color" value={current.hex} onChange={(e) => current.set(e.target.value)} className={styles.hidden} />
        </label>
      </div>
    </div>
  );
}
