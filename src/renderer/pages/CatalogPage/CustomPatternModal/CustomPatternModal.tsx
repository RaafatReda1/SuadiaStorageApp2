import { useState } from 'react';
import { Sparkles } from 'lucide-react';
import type { ColorSurface, CustomPatternBaseStyle, CustomPatternDef } from '../../../../shared/types/inventory';
import { Button } from '../../../components/common/Button/Button';
import { Input } from '../../../components/common/Input/Input';
import { Modal } from '../../../components/common/Modal/Modal';
import { SlabSvgSurface } from '../../../components/common/SlabSvgSurface/SlabSvgSurface';
import { StyleVariantGrid } from './StyleVariantGrid';
import styles from './CustomPatternModal.module.css';

interface CustomPatternModalProps { open: boolean; baseHex: string; secHex: string; accHex: string; onClose: () => void; onSaved: (all: CustomPatternDef[], created: CustomPatternDef) => void; onError: (msg: string) => void; }

export function CustomPatternModal(p: CustomPatternModalProps) {
  const [nameAr, setNameAr] = useState('');
  const [baseStyle, setBaseStyle] = useState<CustomPatternBaseStyle>('calacatta_crack');
  const [angleDeg, setAngleDeg] = useState(35);
  const [density, setDensity] = useState<1 | 2 | 3>(2);
  const [intensity, setIntensity] = useState(68);
  const [busy, setBusy] = useState(false);

  const previewDef: CustomPatternDef = { id: 'preview', nameAr: nameAr || 'نمط جديد', baseStyle, angleDeg, density, intensity };
  const previewColor: ColorSurface = { id: 0, primaryName: nameAr, baseHex: p.baseHex, secondaryHex: p.secHex, accentHex: p.accHex, patternType: 'preview', variantsJson: JSON.stringify({ customPattern: previewDef }), swatchImagePath: null, createdAt: '' };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true);
    try { const all = await window.sdnApi.inventory.saveCustomPattern({ nameAr, baseStyle, angleDeg, density, intensity }); const created = all[all.length - 1]; setNameAr(''); p.onSaved(all, created); p.onClose(); }
    catch (err) { p.onError(err instanceof Error ? err.message : 'فشل حفظ النمط'); } finally { setBusy(false); }
  };

  return (
    <Modal open={p.open} title="تصميم وإضافة نمط جديد" xl onClose={p.onClose}>
      <form className={styles.form} onSubmit={(e) => void submit(e)}>
        <SlabSvgSurface color={previewColor} height={112} />
        <Input label="اسم النمط الجديد *" value={nameAr} onChange={(e) => setNameAr(e.target.value)} placeholder="مثال: تشققات كالاكاتا ذهبي / شرائح مخدّدة" required />
        <StyleVariantGrid value={baseStyle} onChange={setBaseStyle} baseHex={p.baseHex} secHex={p.secHex} accHex={p.accHex} angleDeg={angleDeg} density={density} intensity={intensity} />
        <div className={styles.controls}>
          <label className={styles.slider}><span className={styles.lbl}>زاوية الميل: <strong className="num">{angleDeg}°</strong></span><input type="range" min={0} max={180} value={angleDeg} onChange={(e) => setAngleDeg(Number(e.target.value))} /></label>
          <div className={styles.group}><span className={styles.lbl}>الكثافة</span><div className={styles.chips}>{([{ id: 1, l: 'خفيف' }, { id: 2, l: 'متوسط' }, { id: 3, l: 'كثيف' }] as const).map((d) => <button key={d.id} type="button" className={`${styles.chip} ${density === d.id ? styles.active : ''}`} onClick={() => setDensity(d.id)}>{d.l}</button>)}</div></div>
          <label className={styles.slider}><span className={styles.lbl}>الوضوح: <strong className="num">{intensity}%</strong></span><input type="range" min={25} max={95} value={intensity} onChange={(e) => setIntensity(Number(e.target.value))} /></label>
        </div>
        <div className={styles.actions}><Button type="button" variant="ghost" onClick={p.onClose}>إلغاء</Button><Button type="submit" disabled={busy}><Sparkles size={15} /><span>{busy ? 'جاري الحفظ...' : 'حفظ النمط واستخدامه'}</span></Button></div>
      </form>
    </Modal>
  );
}
