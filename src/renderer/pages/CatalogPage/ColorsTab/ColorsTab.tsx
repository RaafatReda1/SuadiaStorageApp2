import { useState } from 'react';
import { ImagePlus } from 'lucide-react';
import type { ColorSurface, PatternType } from '../../../../shared/types/inventory';
import { Button } from '../../../components/common/Button/Button';
import { Input } from '../../../components/common/Input/Input';
import { Select } from '../../../components/common/Select/Select';
import { SurfaceSwatch } from '../../../components/common/SurfaceSwatch/SurfaceSwatch';
import styles from './ColorsTab.module.css';

interface ColorsTabProps {
  colors: ColorSurface[]; readOnly: boolean; onChanged: () => void;
  onToast: (msg: string, tone: 'ok' | 'err') => void;
}

export function ColorsTab({ colors, readOnly, onChanged, onToast }: ColorsTabProps) {
  const [name, setName] = useState('');
  const [pattern, setPattern] = useState<PatternType>('bold_veins');
  const [baseHex, setBaseHex] = useState('#e8e5dd');
  const [secHex, setSecHex] = useState('#756d63');
  const [accHex, setAccHex] = useState('#b53838');
  const [imgPath, setImgPath] = useState<string | null>(null);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await window.sdnApi.inventory.createColor({ primaryName: name, patternType: imgPath ? 'custom_image' : pattern, baseHex, secondaryHex: secHex, accentHex: accHex, swatchImageSourcePath: imgPath });
      setName(''); setImgPath(null); onChanged(); onToast('تم حفظ اللون / الخامة بنجاح', 'ok');
    } catch (err) { onToast(err instanceof Error ? err.message : 'فشل الحفظ', 'err'); }
  };

  return (
    <div className={styles.wrap}>
      {!readOnly && (
        <form className={styles.form} onSubmit={save}>
          <Input label="اسم اللون / التركيبة" value={name} onChange={(e) => setName(e.target.value)} placeholder="أسود خطي بعروق حمراء" required />
          <Select label="النمط" value={pattern} onChange={(e) => setPattern(e.target.value as PatternType)}>
            <option value="solid">سادة</option><option value="linear_grain">خطي / خشبي</option><option value="light_veins">عروق خفيفة</option><option value="bold_veins">عروق بارزة</option><option value="speckled_mosaic">حبيبي / موزاييك</option><option value="quartz">كوارتز</option><option value="dual_core">لون مزدوج</option>
          </Select>
          <input type="color" value={baseHex} onChange={(e) => setBaseHex(e.target.value)} title="أساسي" className={styles.pick} />
          <input type="color" value={secHex} onChange={(e) => setSecHex(e.target.value)} title="ثانوي" className={styles.pick} />
          <input type="color" value={accHex} onChange={(e) => setAccHex(e.target.value)} title="إضافي" className={styles.pick} />
          <Button variant="secondary" size="sm" onClick={async () => setImgPath(await window.sdnApi.inventory.pickSwatchImage())}><ImagePlus size={15} /></Button>
          <Button type="submit" size="sm">إضافة</Button>
        </form>
      )}
      <div className={styles.grid}>{colors.map((c) => <div key={c.id} className={styles.item}><SurfaceSwatch color={c} height={54} /><strong className={styles.name}>{c.primaryName}</strong><span className={styles.meta}>{c.patternType}</span></div>)}</div>
    </div>
  );
}
