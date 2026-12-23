import type { ColorSurface, CustomPatternDef } from '../../shared/types/inventory';
import { parseCustomPattern } from './patternCatalog';

function rgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean.padEnd(6, '0');
  const r = parseInt(full.slice(0, 2), 16) || 0;
  const g = parseInt(full.slice(2, 4), 16) || 0;
  const b = parseInt(full.slice(4, 6), 16) || 0;
  return `rgba(${r},${g},${b},${alpha})`;
}

function drawCustomCanvas(ctx: CanvasRenderingContext2D, s: number, sec: string, acc: string, def: CustomPatternDef): void {
  const op = Math.max(0.22, Math.min(0.95, def.intensity / 100));
  const step = def.density === 3 ? 28 : def.density === 2 ? 44 : 68;
  const st = def.baseStyle;
  ctx.save();
  ctx.translate(s / 2, s / 2);
  ctx.rotate((def.angleDeg * Math.PI) / 180);
  ctx.translate(-s / 2, -s / 2);

  if (st === 'stripes' || st === 'fluted_slats') {
    for (let x = -s; x < s * 2; x += step) {
      ctx.fillStyle = rgba(sec, st === 'fluted_slats' ? op * 0.45 : op);
      ctx.fillRect(x, -s, st === 'fluted_slats' ? step * 0.44 : Math.max(2, step * 0.14), s * 3);
      ctx.fillStyle = rgba(acc, op * 0.8);
      ctx.fillRect(x + step * 0.5, -s, Math.max(1.5, step * 0.08), s * 3);
    }
  } else if (st === 'dual_band') {
    ctx.fillStyle = rgba(acc, op * 0.58); ctx.fillRect(-s, s * 0.34, s * 3, s * 0.32);
    ctx.strokeStyle = rgba(sec, op * 0.85); ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-s, s * 0.28); ctx.lineTo(s * 2, s * 0.28); ctx.moveTo(-s, s * 0.72); ctx.lineTo(s * 2, s * 0.72); ctx.stroke();
  } else if (st === 'crosshatch' || st === 'diamond_grid') {
    if (st === 'diamond_grid') { ctx.translate(s / 2, s / 2); ctx.rotate(Math.PI / 4); ctx.translate(-s / 2, -s / 2); }
    ctx.strokeStyle = rgba(sec, op * 0.78); ctx.lineWidth = 2;
    for (let i = -s; i < s * 2; i += step) {
      ctx.beginPath(); ctx.moveTo(i, -s); ctx.lineTo(i, s * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-s, i); ctx.lineTo(s * 2, i); ctx.stroke();
    }
    ctx.strokeStyle = rgba(acc, op * 0.55); ctx.lineWidth = 1.2;
    for (let i = -s + step / 2; i < s * 2; i += step) { ctx.beginPath(); ctx.moveTo(i, -s); ctx.lineTo(i, s * 2); ctx.stroke(); }
  } else if (st === 'hexagon') {
    const r = step * 0.42; const hw = r * Math.sqrt(3);
    ctx.strokeStyle = rgba(sec, op * 0.82); ctx.lineWidth = 1.8;
    for (let row = -2; row < s / (r * 1.5) + 4; row++) {
      for (let col = -2; col < s / hw + 4; col++) {
        const cx = col * hw + (row % 2 ? hw / 2 : 0); const cy = row * r * 1.5;
        ctx.beginPath();
        for (let k = 0; k < 6; k++) { const a = (Math.PI / 3) * k - Math.PI / 6; const px = cx + r * Math.cos(a); const py = cy + r * Math.sin(a); if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py); }
        ctx.closePath(); ctx.stroke();
      }
    }
  } else if (st === 'brick_bond') {
    ctx.strokeStyle = rgba(sec, op * 0.8); ctx.lineWidth = 1.8;
    for (let row = -4; row < s * 2 / (step * 0.55); row++) {
      const y = row * step * 0.55; const off = row % 2 === 0 ? 0 : step * 0.7;
      for (let x = -s + off; x < s * 2; x += step * 1.4) { ctx.strokeRect(x, y, step * 1.4, step * 0.55); }
    }
  } else if (st === 'chevron' || st === 'herringbone') {
    ctx.lineWidth = 2.4;
    for (let y = -s; y < s * 2; y += step) {
      ctx.strokeStyle = rgba(sec, op); ctx.beginPath();
      for (let x = -s; x < s * 2; x += step) { ctx.moveTo(x, y + step * 0.35); ctx.lineTo(x + step / 2, y); ctx.lineTo(x + step, y + step * 0.35); }
      ctx.stroke();
      ctx.strokeStyle = rgba(acc, op * 0.8); ctx.beginPath();
      for (let x = -s; x < s * 2; x += step) { ctx.moveTo(x, y + step * 0.8); ctx.lineTo(x + step / 2, y + step * 0.45); ctx.lineTo(x + step, y + step * 0.8); }
      ctx.stroke();
    }
  } else if (st === 'wood_rings') {
    for (let r = step * 0.4; r < s * 1.4; r += step * 0.42) {
      ctx.strokeStyle = rgba(r % (step * 0.84) < step * 0.42 ? sec : acc, op * 0.72); ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.ellipse(s / 2, s / 2, r * 0.65, r, 0, 0, Math.PI * 2); ctx.stroke();
    }
  } else if (st === 'cloudy_onyx') {
    for (let i = 0; i < 6; i++) {
      const cx = ((i * 89) % s); const cy = ((i * 113) % s); const rad = step * 1.6;
      const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, rad);
      g.addColorStop(0, rgba(i % 2 === 0 ? sec : acc, op * 0.38)); g.addColorStop(1, 'transparent');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, rad, 0, Math.PI * 2); ctx.fill();
    }
  } else if (st === 'travertine_bands') {
    for (let y = -s; y < s * 2; y += step * 0.75) {
      ctx.fillStyle = rgba(sec, op * 0.25); ctx.fillRect(-s, y, s * 3, step * 0.22);
      ctx.fillStyle = rgba(acc, op * 0.3); ctx.fillRect(-s, y + step * 0.34, s * 3, step * 0.14);
    }
  } else if (st === 'calacatta_crack') {
    ctx.strokeStyle = rgba(sec, op * 0.9); ctx.lineWidth = 2.4;
    for (let y = -s / 2; y < s * 1.5; y += step * 1.7) {
      ctx.beginPath(); ctx.moveTo(-s, y); ctx.lineTo(s * 0.2, y + 28); ctx.lineTo(s * 0.55, y - 16); ctx.lineTo(s * 0.9, y + 36); ctx.lineTo(s * 2, y + 10); ctx.stroke();
      ctx.strokeStyle = rgba(acc, op * 0.75); ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(s * 0.2, y + 28); ctx.lineTo(s * 0.35, y + 72); ctx.stroke();
    }
  } else if (st === 'dots' || st === 'terrazzo' || st === 'quartz_sparkle') {
    const isT = st === 'terrazzo'; const isQ = st === 'quartz_sparkle';
    for (let y = 0; y < s; y += step) {
      for (let x = 0; x < s; x += step) {
        ctx.fillStyle = rgba(sec, op);
        if (isT) { ctx.beginPath(); ctx.moveTo(x + 4, y + 6); ctx.lineTo(x + 14, y + 3); ctx.lineTo(x + 11, y + 14); ctx.closePath(); ctx.fill(); }
        else if (isQ) { ctx.fillRect(x + 6, y + 6, 3, 3); ctx.fillRect(x + 2, y + 7, 11, 1); ctx.fillRect(x + 7, y + 2, 1, 11); }
        else { ctx.beginPath(); ctx.arc(x + step * 0.25, y + step * 0.25, 2.2, 0, Math.PI * 2); ctx.fill(); }
        ctx.fillStyle = rgba(acc, op * 0.85);
        if (isT) { ctx.beginPath(); ctx.moveTo(x + step * 0.6, y + step * 0.55); ctx.lineTo(x + step * 0.88, y + step * 0.68); ctx.lineTo(x + step * 0.72, y + step * 0.9); ctx.closePath(); ctx.fill(); }
        else { ctx.beginPath(); ctx.arc(x + step * 0.75, y + step * 0.72, isQ ? 1.5 : 1.8, 0, Math.PI * 2); ctx.fill(); }
      }
    }
  } else {
    ctx.lineWidth = st === 'wavy_veins' ? 2.8 : 2.1;
    for (let y = -s; y < s * 2; y += step * 1.4) {
      ctx.strokeStyle = rgba(sec, op); ctx.beginPath(); ctx.moveTo(-s, y);
      for (let x = -s; x < s * 2; x += 64) { ctx.quadraticCurveTo(x + 16, y - 14, x + 32, y); ctx.quadraticCurveTo(x + 48, y + 14, x + 64, y); }
      ctx.stroke();
      ctx.strokeStyle = rgba(acc, op * 0.78); ctx.beginPath(); ctx.moveTo(-s, y + step * 0.65);
      for (let x = -s; x < s * 2; x += 80) { ctx.quadraticCurveTo(x + 20, y + step * 0.65 + 11, x + 40, y + step * 0.65); ctx.quadraticCurveTo(x + 60, y + step * 0.65 - 11, x + 80, y + step * 0.65); }
      ctx.stroke();
    }
  }
  ctx.restore();
}

export function renderSlabTextureDataUrl(color: ColorSurface | null): string {
  if (color?.patternType === 'custom_image' && color.swatchImagePath) return color.swatchImagePath;
  const s = 256;
  const canvas = document.createElement('canvas'); canvas.width = s; canvas.height = s;
  const ctx = canvas.getContext('2d'); if (!ctx) return '';
  const base = color?.baseHex || '#e2e4df'; const sec = color?.secondaryHex || '#9aa09a'; const acc = color?.accentHex || sec;
  const pt = color?.patternType || 'solid';
  ctx.fillStyle = base; ctx.fillRect(0, 0, s, s);
  const custom = parseCustomPattern(color);
  if (custom) drawCustomCanvas(ctx, s, sec, acc, custom);
  else if (pt === 'linear_grain') {
    for (let x = 0; x < s; x += 14) {
      ctx.strokeStyle = rgba(sec, 0.36); ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.bezierCurveTo(x + 5, 80, x - 4, 170, x + 2, s); ctx.stroke();
      ctx.strokeStyle = rgba(acc, 0.25); ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(x + 7, 0); ctx.bezierCurveTo(x + 4, 90, x + 10, 180, x + 6, s); ctx.stroke();
    }
  } else if (pt === 'bold_veins' || pt === 'light_veins') {
    const op = pt === 'bold_veins' ? 0.65 : 0.32; const lw = pt === 'bold_veins' ? 3 : 1.5;
    ctx.strokeStyle = rgba(sec, op); ctx.lineWidth = lw;
    ctx.beginPath(); ctx.moveTo(-10, 38); ctx.bezierCurveTo(60, 10, 120, 95, 270, 58); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-10, 182); ctx.bezierCurveTo(75, 130, 150, 230, 270, 165); ctx.stroke();
    ctx.strokeStyle = rgba(acc, op * 0.85); ctx.lineWidth = lw * 0.78;
    ctx.beginPath(); ctx.moveTo(24, -10); ctx.bezierCurveTo(95, 72, 130, 145, 210, 270); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-10, 122); ctx.bezierCurveTo(85, 88, 175, 155, 270, 118); ctx.stroke();
  } else if (pt === 'speckled_mosaic' || pt === 'quartz') {
    const isQ = pt === 'quartz'; const count = isQ ? 140 : 65;
    for (let i = 0; i < count; i++) {
      ctx.fillStyle = rgba(i % 2 === 0 ? sec : acc, isQ ? 0.5 : 0.72);
      ctx.beginPath(); ctx.arc((i * 73) % s, (i * 137 + 19) % s, isQ ? 1 + (i % 2) * 0.8 : 2 + (i % 4), 0, Math.PI * 2); ctx.fill();
    }
  } else if (pt === 'dual_core') {
    ctx.fillStyle = rgba(acc, 0.55); ctx.fillRect(0, s * 0.34, s, s * 0.32);
    ctx.strokeStyle = rgba(sec, 0.7); ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, s * 0.34); ctx.lineTo(s, s * 0.34); ctx.moveTo(0, s * 0.66); ctx.lineTo(s, s * 0.66); ctx.stroke();
  }
  const sheen = ctx.createLinearGradient(0, 0, s, s);
  sheen.addColorStop(0, 'rgba(255,255,255,0.13)'); sheen.addColorStop(0.5, 'rgba(255,255,255,0.0)'); sheen.addColorStop(1, 'rgba(0,0,0,0.10)');
  ctx.fillStyle = sheen; ctx.fillRect(0, 0, s, s);
  return canvas.toDataURL('image/png');
}

export function renderScrapHatchDataUrl(): string {
  const s = 24; const canvas = document.createElement('canvas'); canvas.width = s; canvas.height = s;
  const ctx = canvas.getContext('2d'); if (!ctx) return '';
  ctx.fillStyle = 'rgba(239, 68, 68, 0.14)'; ctx.fillRect(0, 0, s, s);
  ctx.strokeStyle = 'rgba(239, 68, 68, 0.55)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, s); ctx.lineTo(s, 0); ctx.moveTo(-s / 2, s / 2); ctx.lineTo(s / 2, -s / 2); ctx.moveTo(s / 2, s * 1.5); ctx.lineTo(s * 1.5, s / 2); ctx.stroke();
  return canvas.toDataURL('image/png');
}
