import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import https from 'node:https';
import os from 'node:os';
import path from 'node:path';
import { app, type BrowserWindow } from 'electron';
import type { AppUpdateCheckResult, AppUpdateInfo, AppUpdateProgressEvent } from '../../shared/types/api';
import { createFilteredBackup } from './backupService';

const GITHUB_RELEASES_API = 'https://api.github.com/repos/RaafatReda1/SuadiaStorageApp2/releases/latest';

interface GitHubAsset {
  name: string;
  size: number;
  browser_download_url: string;
}

interface GitHubReleasePayload {
  tag_name?: string;
  name?: string;
  html_url?: string;
  published_at?: string;
  body?: string;
  assets?: GitHubAsset[];
}

let cachedUpdateInfo: AppUpdateInfo | null = null;
let bgCheckScheduled = false;

export function compareSemver(a: string, b: string): number {
  const parse = (v: string) =>
    v
      .replace(/^v/i, '')
      .split('-')[0]
      .split('.')
      .map((n) => Number.parseInt(n, 10) || 0);
  const pa = parse(a);
  const pb = parse(b);
  const len = Math.max(pa.length, pb.length, 3);
  for (let i = 0; i < len; i++) {
    const da = pa[i] ?? 0;
    const db = pb[i] ?? 0;
    if (da > db) return 1;
    if (da < db) return -1;
  }
  return 0;
}

function fetchJsonHttps<T>(url: string, timeoutMs: number): Promise<{ status: number; data: T | null }> {
  return new Promise((resolve) => {
    const req = https.get(
      url,
      {
        timeout: timeoutMs,
        headers: {
          'User-Agent': `SdnStorage/${app.getVersion()}`,
          Accept: 'application/vnd.github+json',
        },
      },
      (res) => {
        const status = res.statusCode ?? 0;
        let raw = '';
        res.setEncoding('utf8');
        res.on('data', (chunk) => { raw += chunk; });
        res.on('end', () => {
          if (status !== 200) {
            resolve({ status, data: null });
            return;
          }
          try {
            resolve({ status, data: JSON.parse(raw) as T });
          } catch {
            resolve({ status: 0, data: null });
          }
        });
      },
    );
    req.on('timeout', () => { req.destroy(); resolve({ status: 0, data: null }); });
    req.on('error', () => resolve({ status: 0, data: null }));
  });
}

function downloadWithRedirects(
  urlStr: string,
  destPath: string,
  expectedBytes: number,
  onPct: (pct: number) => void,
  redirectsLeft = 6,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const client = urlStr.startsWith('https:') ? https : http;
    const req = client.get(
      urlStr,
      {
        timeout: 30_000,
        headers: { 'User-Agent': `SdnStorage/${app.getVersion()}` },
      },
      (res) => {
        const code = res.statusCode ?? 0;
        if ([301, 302, 303, 307, 308].includes(code) && res.headers.location) {
          res.resume();
          if (redirectsLeft <= 0) {
            reject(new Error('تجاوز عدد التحويلات أثناء تنزيل التحديث'));
            return;
          }
          const nextUrl = new URL(res.headers.location, urlStr).toString();
          void downloadWithRedirects(nextUrl, destPath, expectedBytes, onPct, redirectsLeft - 1).then(resolve, reject);
          return;
        }
        if (code !== 200) {
          res.resume();
          reject(new Error(`تعذر تنزيل ملف التحديث (رمز ${code})`));
          return;
        }
        const total = Number(res.headers['content-length']) || expectedBytes || 0;
        let received = 0;
        const out = fs.createWriteStream(destPath);
        res.on('data', (chunk: Buffer) => {
          received += chunk.length;
          if (total > 0) {
            const pct = Math.min(94, 15 + Math.round((received / total) * 79));
            onPct(pct);
          }
        });
        out.on('finish', () => out.close(() => resolve()));
        out.on('error', (err) => {
          if (fs.existsSync(destPath)) fs.rmSync(destPath, { force: true });
          reject(err);
        });
        res.pipe(out);
      },
    );
    req.on('timeout', () => {
      req.destroy(new Error('انتهت مهلة الاتصال أثناء تنزيل التحديث'));
    });
    req.on('error', (err) => reject(err));
  });
}

function emitEvent(win: BrowserWindow | null, ev: AppUpdateProgressEvent): void {
  if (win && !win.isDestroyed()) {
    win.webContents.send('sdn:updater:event', ev);
  }
}

export async function checkForUpdates(timeoutMs = 5000): Promise<AppUpdateCheckResult> {
  const currentVersion = app.getVersion() || '1.0.0';
  const { status, data } = await fetchJsonHttps<GitHubReleasePayload>(GITHUB_RELEASES_API, timeoutMs);
  if (status === 404) {
    return { status: 'up_to_date', messageAr: 'لا توجد إصدارات أحدث منشورة بعد — نسختك الحالية هي الأحدث.' };
  }
  if (status !== 200 || !data?.tag_name) {
    return { status: 'offline', messageAr: 'تعذر الوصول إلى خادم التحديثات (لا يوجد اتصال بالإنترنت).' };
  }
  const latestVersion = data.tag_name.replace(/^v/i, '').trim();
  if (compareSemver(latestVersion, currentVersion) <= 0) {
    cachedUpdateInfo = null;
    return { status: 'up_to_date', messageAr: `تطبيق سدن محدّث لأحدث إصدار (${currentVersion}).` };
  }
  const assets = data.assets ?? [];
  const exeAsset =
    assets.find((a) => /^Sdn-Setup-.*\.exe$/i.test(a.name)) ??
    assets.find((a) => /\.exe$/i.test(a.name));
  if (!exeAsset?.browser_download_url) {
    return { status: 'up_to_date', messageAr: `الإصدار ${latestVersion} قيد التجهيز على GitHub.` };
  }

  const info: AppUpdateInfo = {
    currentVersion,
    latestVersion,
    tagName: data.tag_name,
    releaseUrl: data.html_url || 'https://github.com/RaafatReda1/SuadiaStorageApp2/releases/latest',
    downloadUrl: exeAsset.browser_download_url,
    assetName: exeAsset.name,
    assetSizeBytes: exeAsset.size || 0,
    publishedAt: data.published_at || '',
    notes: (data.body || '').trim(),
    canAutoInstall: app.isPackaged,
  };
  cachedUpdateInfo = info;
  return {
    status: 'available',
    info,
    messageAr: `يتوفر إصدار جديد (${info.latestVersion}) جاهز للتحديث الآمن.`,
  };
}

export function startBackgroundUpdateCheck(win: BrowserWindow): void {
  if (bgCheckScheduled) return;
  bgCheckScheduled = true;
  setTimeout(() => {
    if (win.isDestroyed()) return;
    void checkForUpdates(4500)
      .then((res) => {
        if (res.status === 'available' && res.info) {
          emitEvent(win, {
            phase: 'available',
            pct: 0,
            messageAr: res.messageAr,
            info: res.info,
          });
        }
      })
      .catch(() => { /* silently stay offline-safe */ });
  }, 4500);
}

export async function downloadAndInstallUpdate(
  win: BrowserWindow | null,
  backupsDir: string,
  actor: { id: number | null; fullName: string },
): Promise<void> {
  let info = cachedUpdateInfo;
  if (!info) {
    const res = await checkForUpdates(6000);
    if (res.status !== 'available' || !res.info) {
      throw new Error(res.messageAr);
    }
    info = res.info;
  }
  if (!app.isPackaged) {
    throw new Error('التحديث التلقائي التثبيتي يعمل مع النسخة المثبتة Sdn.exe فقط (وضع التطوير حالياً).');
  }

  try {
    emitEvent(win, {
      phase: 'backing_up',
      pct: 8,
      messageAr: 'جاري إنشاء نسخة احتياطية كاملة لحماية بياناتك قبل التحديث...',
      info,
    });
    const stamp = new Date().toISOString().slice(0, 19).replace('T', '_').replace(/:/g, '-');
    createFilteredBackup(
      {
        folderName: `pre_update_${info.latestVersion}_${stamp}`,
        useDefaultPath: true,
        notes: `نسخة أمان تلقائية قبل التحديث من ${info.currentVersion} إلى ${info.latestVersion}`,
        filter: {},
      },
      backupsDir,
      actor,
    );

    emitEvent(win, {
      phase: 'downloading',
      pct: 15,
      messageAr: 'تم حفظ النسخة الاحتياطية — جاري تنزيل التحديث من GitHub...',
      info,
    });
    const safeName = path.basename(info.assetName).replace(/[^a-zA-Z0-9._-]/g, '') || `Sdn-Setup-${info.latestVersion}.exe`;
    const destExe = path.join(os.tmpdir(), safeName);
    await downloadWithRedirects(info.downloadUrl, destExe, info.assetSizeBytes, (pct) => {
      emitEvent(win, {
        phase: 'downloading',
        pct,
        messageAr: `جاري تنزيل التحديث (${pct}%)...`,
        info,
      });
    });

    const stat = fs.statSync(destExe);
    if (stat.size < 1_000_000 || (info.assetSizeBytes > 0 && stat.size !== info.assetSizeBytes)) {
      fs.rmSync(destExe, { force: true });
      throw new Error('حجم ملف التحديث المنزل غير مكتمل؛ يرجى المحاولة لاحقاً.');
    }

    emitEvent(win, {
      phase: 'ready',
      pct: 100,
      messageAr: 'اكتمل التنزيل — سيتم إعادة تشغيل سدن لتطبيق التحديث...',
      info,
    });
    const installDir = path.dirname(app.getPath('exe'));
    spawn(destExe, ['--sdn-update', `--target-dir=${installDir}`], {
      detached: true,
      stdio: 'ignore',
      windowsHide: false,
    }).unref();
    setTimeout(() => app.quit(), 450);
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'تعذر إتمام التحديث';
    emitEvent(win, { phase: 'error', pct: 0, messageAr: msg, error: msg, info });
    throw err;
  }
}
