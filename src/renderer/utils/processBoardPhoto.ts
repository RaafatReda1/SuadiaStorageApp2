export interface CropRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface PhotoProcessOptions {
  crop: CropRect;
  rotationDeg: number;
  fineAngleDeg: number;
  autoEnhance: boolean;
  brightness: number;
  contrast: number;
  sharpness: number;
  flattenLighting: boolean;
}

export interface ProcessedBoardPhoto {
  dataUrl: string;
  baseHex: string;
  secondaryHex: string;
  width: number;
  height: number;
  approxKb: number;
}

export const FULL_CROP: CropRect = { x: 0, y: 0, w: 1, h: 1 };

export const DEFAULT_PHOTO_OPTIONS: PhotoProcessOptions = {
  crop: FULL_CROP,
  rotationDeg: 0,
  fineAngleDeg: 0,
  autoEnhance: true,
  brightness: 4,
  contrast: 12,
  sharpness: 38,
  flattenLighting: true,
};

const OUT_W = 720;
const OUT_H = 360;

function clampByte(v: number): number {
  return v < 0 ? 0 : v > 255 ? 255 : Math.round(v);
}

function toHex(r: number, g: number, b: number): string {
  const h = (n: number) => clampByte(n).toString(16).padStart(2, '0');
  return `#${h(r)}${h(g)}${h(b)}`;
}

function getSourceDims(src: HTMLImageElement | HTMLVideoElement): { w: number; h: number } {
  if (src instanceof HTMLVideoElement) {
    return { w: src.videoWidth || 1280, h: src.videoHeight || 720 };
  }
  return { w: src.naturalWidth || src.width || 800, h: src.naturalHeight || src.height || 400 };
}

export function buildRotatedCanvas(
  source: HTMLImageElement | HTMLVideoElement,
  rotationDeg: number,
  fineAngleDeg: number,
  maxSide = 1100,
): HTMLCanvasElement {
  const { w: rawW, h: rawH } = getSourceDims(source);
  const scaleDown = Math.min(1, maxSide / Math.max(rawW, rawH));
  const srcW = Math.max(1, Math.round(rawW * scaleDown));
  const srcH = Math.max(1, Math.round(rawH * scaleDown));
  const swapped = Math.abs(rotationDeg % 180) === 90;
  const outW = swapped ? srcH : srcW;
  const outH = swapped ? srcW : srcH;

  const totalRad = ((rotationDeg + fineAngleDeg) * Math.PI) / 180;
  const fineRad = (Math.abs(fineAngleDeg) * Math.PI) / 180;
  // Slightly scale up when fine-tilting to keep corners filled with slab texture
  const fillScale = 1 + Math.sin(fineRad) * 0.65;

  const canvas = document.createElement('canvas');
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('تعذر تهيئة مساحة تدوير الصورة.');

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.fillStyle = '#e5e7eb';
  ctx.fillRect(0, 0, outW, outH);
  ctx.save();
  ctx.translate(outW / 2, outH / 2);
  ctx.rotate(totalRad);
  ctx.scale(fillScale, fillScale);
  ctx.drawImage(source, -srcW / 2, -srcH / 2, srcW, srcH);
  ctx.restore();
  return canvas;
}

export function renderRotatedPreview(
  source: HTMLImageElement,
  rotationDeg: number,
  fineAngleDeg: number,
): { url: string; width: number; height: number } {
  const c = buildRotatedCanvas(source, rotationDeg, fineAngleDeg, 760);
  return { url: c.toDataURL('image/jpeg', 0.85), width: c.width, height: c.height };
}

function applyUnsharpPass(data: Uint8ClampedArray, w: number, h: number, amount: number): void {
  if (amount <= 0) return;
  const copy = new Uint8ClampedArray(data);
  const weight = (amount / 100) * 0.65;
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const idx = (y * w + x) * 4;
      for (let c = 0; c < 3; c++) {
        const center = copy[idx + c];
        const blur =
          (copy[((y - 1) * w + x) * 4 + c] +
            copy[((y + 1) * w + x) * 4 + c] +
            copy[(y * w + (x - 1)) * 4 + c] +
            copy[(y * w + (x + 1)) * 4 + c]) *
          0.25;
        data[idx + c] = clampByte(center + (center - blur) * weight);
      }
    }
  }
}

function analyzeHistogramAndColor(data: Uint8ClampedArray, w: number, h: number) {
  const lumHist = new Uint32Array(256);
  let sumR = 0;
  let sumG = 0;
  let sumB = 0;
  let count = 0;
  for (let y = 0; y < h; y += 4) {
    for (let x = 0; x < w; x += 4) {
      const idx = (y * w + x) * 4;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];
      lumHist[Math.min(255, Math.round(0.299 * r + 0.587 * g + 0.114 * b))] += 1;
      sumR += r;
      sumG += g;
      sumB += b;
      count += 1;
    }
  }
  const lowCut = Math.max(1, Math.floor(count * 0.02));
  const highCut = Math.max(1, Math.floor(count * 0.98));
  let acc = 0;
  let p2 = 0;
  let p98 = 255;
  for (let i = 0; i < 256; i++) { acc += lumHist[i]; if (acc >= lowCut) { p2 = i; break; } }
  acc = 0;
  for (let i = 0; i < 256; i++) { acc += lumHist[i]; if (acc >= highCut) { p98 = i; break; } }
  const avgR = sumR / Math.max(1, count);
  const avgG = sumG / Math.max(1, count);
  const avgB = sumB / Math.max(1, count);
  const gray = (avgR + avgG + avgB) / 3 || 128;
  const clampGain = (g: number) => Math.max(0.86, Math.min(1.16, g));
  const wbR = 1 + (clampGain(gray / Math.max(1, avgR)) - 1) * 0.28;
  const wbG = 1 + (clampGain(gray / Math.max(1, avgG)) - 1) * 0.28;
  const wbB = 1 + (clampGain(gray / Math.max(1, avgB)) - 1) * 0.28;
  return { p2, p98, wbR, wbG, wbB };
}

function extractPaletteHex(data: Uint8ClampedArray, w: number, h: number): {
  baseHex: string;
  secondaryHex: string;
} {
  let sumR = 0;
  let sumG = 0;
  let sumB = 0;
  const samples: Array<{ r: number; g: number; b: number; lum: number }> = [];
  for (let gy = 1; gy <= 6; gy++) {
    for (let gx = 1; gx <= 8; gx++) {
      const x = Math.min(w - 1, Math.floor((gx / 9) * w));
      const y = Math.min(h - 1, Math.floor((gy / 7) * h));
      const idx = (y * w + x) * 4;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];
      sumR += r;
      sumG += g;
      sumB += b;
      samples.push({ r, g, b, lum: 0.299 * r + 0.587 * g + 0.114 * b });
    }
  }
  const n = Math.max(1, samples.length);
  const avgR = sumR / n;
  const avgG = sumG / n;
  const avgB = sumB / n;
  const avgLum = 0.299 * avgR + 0.587 * avgG + 0.114 * avgB;
  samples.sort((a, b) => Math.abs(b.lum - avgLum) - Math.abs(a.lum - avgLum));
  const vein = samples[0] ?? { r: avgR * 0.78, g: avgG * 0.78, b: avgB * 0.78 };
  return { baseHex: toHex(avgR, avgG, avgB), secondaryHex: toHex(vein.r, vein.g, vein.b) };
}

export function processBoardPhoto(
  source: HTMLImageElement | HTMLVideoElement,
  options: PhotoProcessOptions,
): ProcessedBoardPhoto {
  const rotCanvas = buildRotatedCanvas(source, options.rotationDeg, options.fineAngleDeg, 1200);
  const rw = rotCanvas.width;
  const rh = rotCanvas.height;

  const cx = Math.max(0, Math.min(0.92, options.crop.x)) * rw;
  const cy = Math.max(0, Math.min(0.92, options.crop.y)) * rh;
  const cw = Math.max(20, Math.min(rw - cx, options.crop.w * rw));
  const ch = Math.max(20, Math.min(rh - cy, options.crop.h * rh));

  const canvas = document.createElement('canvas');
  canvas.width = OUT_W;
  canvas.height = OUT_H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('تعذر تهيئة محرك معالجة الصور.');

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(rotCanvas, cx, cy, cw, ch, 0, 0, OUT_W, OUT_H);

  const imgData = ctx.getImageData(0, 0, OUT_W, OUT_H);
  const { data } = imgData;
  const { p2, p98, wbR, wbG, wbB } = analyzeHistogramAndColor(data, OUT_W, OUT_H);
  const span = Math.max(24, p98 - p2);
  const contrastFactor = Math.pow((100 + options.contrast) / 100, 1.35);
  const brightOffset = options.brightness * 1.4;

  for (let y = 0; y < OUT_H; y++) {
    const ny = (y / OUT_H - 0.5) * 2;
    for (let x = 0; x < OUT_W; x++) {
      const nx = (x / OUT_W - 0.5) * 2;
      const idx = (y * OUT_W + x) * 4;
      let r = data[idx];
      let g = data[idx + 1];
      let b = data[idx + 2];

      if (options.flattenLighting) {
        const dist2 = nx * nx * 0.65 + ny * ny * 0.55;
        const lift = 1 + Math.min(0.14, dist2 * 0.11);
        r *= lift; g *= lift; b *= lift;
      }

      if (options.autoEnhance) {
        r *= wbR; g *= wbG; b *= wbB;
        const stretch = (v: number) => ((v - p2) / span) * 255;
        r = r * 0.45 + stretch(r) * 0.55;
        g = g * 0.45 + stretch(g) * 0.55;
        b = b * 0.45 + stretch(b) * 0.55;
      }

      data[idx] = clampByte((r - 128) * contrastFactor + 128 + brightOffset);
      data[idx + 1] = clampByte((g - 128) * contrastFactor + 128 + brightOffset);
      data[idx + 2] = clampByte((b - 128) * contrastFactor + 128 + brightOffset);
      data[idx + 3] = 255;
    }
  }

  applyUnsharpPass(data, OUT_W, OUT_H, options.sharpness);
  ctx.putImageData(imgData, 0, 0);

  const palette = extractPaletteHex(data, OUT_W, OUT_H);
  const dataUrl = canvas.toDataURL('image/jpeg', 0.86);
  const approxKb = Math.max(1, Math.round((dataUrl.length * 0.75) / 1024));
  return { dataUrl, baseHex: palette.baseHex, secondaryHex: palette.secondaryHex, width: OUT_W, height: OUT_H, approxKb };
}
