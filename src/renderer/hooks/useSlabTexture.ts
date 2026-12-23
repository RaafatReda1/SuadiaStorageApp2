import { useEffect, useState } from 'react';
import type { ColorSurface } from '../../shared/types/inventory';
import { renderScrapHatchDataUrl, renderSlabTextureDataUrl } from '../utils/renderSlabTexture';

export function useSlabTexture(color: ColorSurface | null) {
  const [slabImg, setSlabImg] = useState<HTMLImageElement | null>(null);
  const [scrapImg, setScrapImg] = useState<HTMLImageElement | null>(null);

  useEffect(() => {
    const url = renderSlabTextureDataUrl(color);
    if (!url) { setSlabImg(null); return; }
    const img = new Image();
    img.onload = () => setSlabImg(img);
    img.src = url;
  }, [color]);

  useEffect(() => {
    const url = renderScrapHatchDataUrl();
    if (!url) return;
    const img = new Image();
    img.onload = () => setScrapImg(img);
    img.src = url;
  }, []);

  return { slabImg, scrapImg };
}
