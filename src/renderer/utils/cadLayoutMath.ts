import type { CutMode } from '../../shared/types/movements';

export interface CadLayout {
  ox: number;
  oy: number;
  slabPxW: number;
  slabPxH: number;
  activePxX: number;
  activePxY: number;
  activePxW: number;
  activePxH: number;
  pxPerCmX: number;
  pxPerCmY: number;
  cutPxW: number;
  cutPxH: number;
  gapPx: number;
  utilizationPct: number;
  remPct: number;
}

export function snapCm(val: number, step: number, max: number): number {
  const snapped = Math.round(val / step) * step;
  return Math.max(step, Math.min(max, snapped));
}

export function computeCadLayout(params: {
  stageW: number;
  stageH: number;
  sourceL: number;
  sourceW: number;
  cutL: number;
  cutW: number;
  cutMode: CutMode;
  activeRect?: { x: number; y: number; lengthCm: number; widthCm: number };
}): CadLayout {
  const { stageW, stageH, sourceL, sourceW, cutL, cutW, cutMode, activeRect } = params;
  const padLeft = 58;
  const padRight = 32;
  const padTop = 50;
  const padBottom = 42;
  const availW = Math.max(200, stageW - padLeft - padRight);
  const availH = Math.max(120, stageH - padTop - padBottom);

  const safeL = Math.max(1, sourceL);
  const safeW = Math.max(1, sourceW);
  const ratio = safeW / safeL;

  let slabPxW = availW;
  let slabPxH = slabPxW * ratio;
  if (slabPxH > availH) {
    slabPxH = availH;
    slabPxW = slabPxH / ratio;
  }
  // Ensure narrow slabs remain visually comfortable to drag
  if (slabPxH < 120) {
    slabPxH = Math.min(availH, 128);
  }

  const ox = padLeft + (availW - slabPxW) / 2;
  const oy = padTop + (availH - slabPxH) / 2;
  const pxPerCmX = slabPxW / safeL;
  const pxPerCmY = slabPxH / safeW;
  const actL = activeRect ? activeRect.lengthCm : safeL;
  const actW = activeRect ? activeRect.widthCm : safeW;
  const activePxX = ox + (activeRect ? activeRect.x * pxPerCmX : 0);
  const activePxY = oy + (activeRect ? activeRect.y * pxPerCmY : 0);
  const activePxW = Math.min(slabPxW, Math.max(1, actL * pxPerCmX));
  const activePxH = Math.min(slabPxH, Math.max(1, actW * pxPerCmY));
  const cutPxW = Math.min(activePxW, Math.max(0, cutL * pxPerCmX));
  const cutPxH = Math.min(activePxH, Math.max(0, cutW * pxPerCmY));
  const totalArea = Math.max(1, actL * actW);
  const cutArea = Math.min(totalArea, Math.max(0, cutL * cutW));
  const utilizationPct = cutMode === 'whole' ? 100 : Math.round((cutArea / totalArea) * 100);
  const remPct = Math.max(0, 100 - utilizationPct);

  return {
    ox,
    oy,
    slabPxW,
    slabPxH,
    activePxX,
    activePxY,
    activePxW,
    activePxH,
    pxPerCmX,
    pxPerCmY,
    cutPxW,
    cutPxH,
    gapPx: cutMode === 'whole' ? 0 : 6,
    utilizationPct,
    remPct,
  };
}
