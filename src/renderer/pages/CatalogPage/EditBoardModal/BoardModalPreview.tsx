import { useState } from 'react';
import { ImageUp } from 'lucide-react';
import type { ColorSurface } from '../../../../shared/types/inventory';
import { SlabSvgSurface } from '../../../components/common/SlabSvgSurface/SlabSvgSurface';
import { BoardPhotoStudioModal, type BoardPhotoStudioResult } from '../../../components/modals/BoardPhotoStudioModal/BoardPhotoStudioModal';
import styles from './BoardModalPreview.module.css';

interface BoardModalPreviewProps {
  color: ColorSurface | null; boardName: string; marginPct: number;
  onColorCreated: (created: ColorSurface) => void;
}

export function BoardModalPreview({ color, boardName, marginPct, onColorCreated }: BoardModalPreviewProps) {
  const [studioOpen, setStudioOpen] = useState(false);
  const handleConfirm = async (res: BoardPhotoStudioResult) => {
    const created = await window.sdnApi.inventory.createColor({
      primaryName: res.colorName || `${boardName || 'لوح'} - صورة حقيقية`,
      patternType: 'custom_image', baseHex: res.baseHex, secondaryHex: res.secondaryHex, accentHex: res.baseHex,
      swatchImageSourcePath: res.swatchUrl,
    });
    onColorCreated(created);
  };
  return (
    <div className={styles.preview}>
      <SlabSvgSurface color={color} height={54} />
      <div className={styles.bar}>
        <button type="button" className={styles.camBtn} onClick={() => setStudioOpen(true)}>
          <ImageUp size={14} /><span>رفع ومعالجة صورة حقيقية للوح</span>
        </button>
        <span className={styles.marginTag}>هامش الربح المتوقع: <strong className={marginPct >= 0 ? styles.ok : styles.err}><span className="num">{marginPct}%</span></strong></span>
      </div>
      <BoardPhotoStudioModal open={studioOpen} initialName={boardName ? `${boardName} - حقيقي` : ''} onClose={() => setStudioOpen(false)} onConfirm={handleConfirm} />
    </div>
  );
}
