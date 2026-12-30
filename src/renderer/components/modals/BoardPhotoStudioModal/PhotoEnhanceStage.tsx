import { Crop, Eye, ImageUp, RotateCw, Sparkles } from 'lucide-react';
import type { ColorSurface } from '../../../../shared/types/inventory';
import type { PhotoProcessOptions, ProcessedBoardPhoto } from '../../../utils/processBoardPhoto';
import { Input } from '../../common/Input/Input';
import { SlabSvgSurface } from '../../common/SlabSvgSurface/SlabSvgSurface';
import { InteractiveCropBox } from './InteractiveCropBox';
import styles from './PhotoEnhanceStage.module.css';

interface PhotoEnhanceStageProps {
  processed: ProcessedBoardPhoto | null; rawPreviewUrl: string; rotatedPreviewUrl: string;
  showOriginal: boolean; setShowOriginal: (v: boolean) => void; options: PhotoProcessOptions;
  onOption: <K extends keyof PhotoProcessOptions>(k: K, val: PhotoProcessOptions[K]) => void;
  onRotate: () => void; onResetCrop: () => void; onReset: () => void; onRetake: () => void;
  colorName: string; setColorName: (v: string) => void; showNameInput?: boolean;
}

export function PhotoEnhanceStage(p: PhotoEnhanceStageProps) {
  const activeImg = p.showOriginal && p.rawPreviewUrl ? p.rawPreviewUrl : p.processed?.dataUrl ?? null;
  const slab: ColorSurface = { id: 0, primaryName: p.colorName || 'معاينة اللوح', baseHex: p.processed?.baseHex ?? '#d8dad3', secondaryHex: p.processed?.secondaryHex ?? null, accentHex: null, patternType: 'custom_image', variantsJson: null, swatchImagePath: activeImg, createdAt: '' };
  return (
    <div className={styles.grid}>
      <div className={styles.previewCol}>
        <InteractiveCropBox imageUrl={p.rotatedPreviewUrl || p.rawPreviewUrl} crop={p.options.crop} onChange={(c) => p.onOption('crop', c)} />
        <div className={styles.slabStrip}><span className={styles.stripLbl}>معاينة اللوح بعد القص والمعالجة:</span><SlabSvgSurface color={slab} height={54} /></div>
        <div className={styles.metaBar}>
          <span className={styles.badge}><bdi dir="ltr" className="num">720×360</bdi> ({p.processed?.approxKb ?? 0} KB)</span>
          <div className={styles.swatches}><span title={slab.baseHex} style={{ background: slab.baseHex }} />{slab.secondaryHex && <span title={slab.secondaryHex} style={{ background: slab.secondaryHex }} />}</div>
          {p.rawPreviewUrl && <button type="button" className={styles.miniBtn} onClick={() => p.setShowOriginal(!p.showOriginal)}><Eye size={12} /><span>{p.showOriginal ? 'عرض المعالجة' : 'مقارنة الأصل'}</span></button>}
        </div>
        <div className={styles.quickBtns}>
          <button type="button" className={styles.miniBtn} onClick={p.onRotate}><RotateCw size={13} /><span>تدوير 90°</span></button>
          <button type="button" className={styles.miniBtn} onClick={p.onResetCrop}><Crop size={13} /><span>إلغاء القص</span></button>
          <button type="button" className={styles.miniBtn} onClick={p.onReset}><Sparkles size={13} /><span>ضبط افتراضي</span></button>
          <button type="button" className={styles.miniBtn} onClick={p.onRetake}><ImageUp size={13} /><span>تغيير الصورة</span></button>
        </div>
      </div>
      <div className={styles.ctrlCol}>
        {p.showNameInput && <Input label="اسم اللون / المظهر" value={p.colorName} onChange={(e) => p.setColorName(e.target.value)} placeholder="مثال: كالاكاتا طبيعي" />}
        <div className={styles.toggles}>
          <label className={styles.chk}><input type="checkbox" checked={p.options.autoEnhance} onChange={(e) => p.onOption('autoEnhance', e.target.checked)} /><span>تصحيح توازن الألوان والسطوع تلقائياً</span></label>
          <label className={styles.chk}><input type="checkbox" checked={p.options.flattenLighting} onChange={(e) => p.onOption('flattenLighting', e.target.checked)} /><span>توحيد الإضاءة وإزالة ظلال الحواف</span></label>
        </div>
        <label className={styles.slider}><span>استقامة وتدوير الزاوية (<bdi dir="ltr" className="num">{p.options.fineAngleDeg > 0 ? `+${p.options.fineAngleDeg}` : p.options.fineAngleDeg}°</bdi>)</span><input type="range" min="-45" max="45" step="0.5" value={p.options.fineAngleDeg} onChange={(e) => p.onOption('fineAngleDeg', Number(e.target.value))} /></label>
        <label className={styles.slider}><span>السطوع (<bdi dir="ltr" className="num">{p.options.brightness}</bdi>)</span><input type="range" min="-35" max="35" step="1" value={p.options.brightness} onChange={(e) => p.onOption('brightness', Number(e.target.value))} /></label>
        <label className={styles.slider}><span>التباين وإبراز العروق (<bdi dir="ltr" className="num">{p.options.contrast}</bdi>)</span><input type="range" min="-25" max="35" step="1" value={p.options.contrast} onChange={(e) => p.onOption('contrast', Number(e.target.value))} /></label>
        <label className={styles.slider}><span>حدة التفاصيل (<bdi dir="ltr" className="num">{p.options.sharpness}%</bdi>)</span><input type="range" min="0" max="80" step="2" value={p.options.sharpness} onChange={(e) => p.onOption('sharpness', Number(e.target.value))} /></label>
      </div>
    </div>
  );
}
