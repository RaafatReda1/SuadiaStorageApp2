import { app } from 'electron';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export const SWATCH_PROTOCOL = 'sdn-swatch';

const ALLOWED_EXT = new Set(['.jpg', '.jpeg', '.png', '.webp']);

/**
 * Resolves the dedicated external directory for board surface swatches.
 * Stored outside app.asar and outside SQLite so the app bundle and database stay compact.
 */
export function resolveSwatchesDir(): string {
  const dir = path.join(app.getPath('userData'), 'swatches');
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

export function buildSwatchUrl(fileName: string): string {
  return `${SWATCH_PROTOCOL}://${encodeURIComponent(fileName)}`;
}

/**
 * Saves a processed image data URL (JPEG/WebP/PNG) into the external swatches folder
 * and returns a lightweight sdn-swatch:// URL reference for SQLite.
 */
export function saveProcessedSwatchDataUrl(dataUrl: string): {
  swatchUrl: string;
  filePath: string;
} {
  const match = /^data:image\/(jpeg|jpg|png|webp);base64,([A-Za-z0-9+/=]+)$/i.exec(dataUrl.trim());
  if (!match) {
    throw new Error('صيغة الصورة المعالجة غير صالحة للحفظ.');
  }
  const rawType = match[1].toLowerCase();
  const ext = rawType === 'png' ? '.png' : rawType === 'webp' ? '.webp' : '.jpg';
  const dir = resolveSwatchesDir();
  const id = crypto.randomBytes(5).toString('hex');
  const fileName = `board-${Date.now()}-${id}${ext}`;
  const filePath = path.join(dir, fileName);
  const buffer = Buffer.from(match[2], 'base64');
  fs.writeFileSync(filePath, buffer);
  return { swatchUrl: buildSwatchUrl(fileName), filePath };
}

/**
 * Copies a user-picked image file into the external swatches folder
 * and returns its sdn-swatch:// URL reference.
 */
export function copyExternalFileToSwatch(srcPath: string, customSwatchesDir?: string): string {
  if (!fs.existsSync(srcPath)) {
    throw new Error('تعذر العثور على ملف الصورة المحدد.');
  }
  const dir = customSwatchesDir || resolveSwatchesDir();
  fs.mkdirSync(dir, { recursive: true });
  const rawExt = path.extname(srcPath).toLowerCase();
  const ext = ALLOWED_EXT.has(rawExt) ? rawExt : '.jpg';
  const id = crypto.randomBytes(4).toString('hex');
  const fileName = `swatch-${Date.now()}-${id}${ext}`;
  const dest = path.join(dir, fileName);
  fs.copyFileSync(srcPath, dest);
  return buildSwatchUrl(fileName);
}

/**
 * Reads an external swatch image buffer safely from sdn-swatch://<fileName> URLs.
 */
export function readSwatchFile(rawUrl: string): { buffer: Buffer; mimeType: string } | null {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== `${SWATCH_PROTOCOL}:`) return null;
    // With standard custom schemes, `sdn-swatch://file.jpg` places file.jpg in hostname or pathname
    const rawCandidate = decodeURIComponent(
      parsed.hostname ? `${parsed.hostname}${parsed.pathname === '/' ? '' : parsed.pathname}` : parsed.pathname,
    );
    const safeName = path.basename(rawCandidate).replace(/[/\\]/g, '');
    if (!safeName || safeName === '.' || safeName === '..') return null;

    const fullPath = path.join(resolveSwatchesDir(), safeName);
    const resolvedDir = path.resolve(resolveSwatchesDir());
    const resolvedFile = path.resolve(fullPath);
    if (!resolvedFile.startsWith(resolvedDir + path.sep) || !fs.existsSync(resolvedFile)) {
      return null;
    }

    const ext = path.extname(safeName).toLowerCase();
    const mimeType =
      ext === '.png'
        ? 'image/png'
        : ext === '.webp'
          ? 'image/webp'
          : 'image/jpeg';
    return { buffer: fs.readFileSync(resolvedFile), mimeType };
  } catch {
    return null;
  }
}
