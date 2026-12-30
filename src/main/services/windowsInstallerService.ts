import { execFile, spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { app } from 'electron';
import type { ExistingInstallInfo, InstallerDefaults, InstallerOptionsPayload, InstallerProgressEvent } from '../../shared/types/installer';
import { getAppPreferences, saveAppPreferences, stagePendingImport } from './appPreferencesService';

const UNINSTALL_REG_KEY = 'HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\SdnStorageApp';
const RUN_REG_KEY = 'HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Run';

function runPs(script: string): Promise<string> {
  const encoded = Buffer.from(script, 'utf16le').toString('base64');
  return new Promise((resolve) => {
    execFile('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-EncodedCommand', encoded], { windowsHide: true }, (_err, stdout) => {
      resolve((stdout || '').trim());
    });
  });
}

function runReg(args: string[]): Promise<string> {
  return new Promise((resolve) => {
    execFile('reg.exe', args, { windowsHide: true }, (_err, stdout) => resolve((stdout || '').trim()));
  });
}

export async function detectExistingInstall(): Promise<ExistingInstallInfo> {
  const userDataDir = app.getPath('userData');
  const hasUserData = fs.existsSync(path.join(userDataDir, 'sdn-storage.db'));
  const prefs = getAppPreferences();
  const candidates = [
    path.join(process.env.LOCALAPPDATA || app.getPath('appData'), 'Programs', 'Sdn'),
    path.join(process.env.ProgramFiles || 'C:\\Program Files', 'Sdn'),
  ];
  let regDir: string | null = null;
  let version: string | null = null;
  const regOut = await runReg(['query', UNINSTALL_REG_KEY]);
  if (regOut) {
    const mLoc = regOut.match(/InstallLocation\s+REG_SZ\s+(.+)/i);
    const mVer = regOut.match(/DisplayVersion\s+REG_SZ\s+(.+)/i);
    if (mLoc?.[1]) regDir = mLoc[1].trim();
    if (mVer?.[1]) version = mVer[1].trim();
  }
  const allDirs = regDir ? [regDir, ...candidates] : candidates;
  const foundDir = allDirs.find((d) => fs.existsSync(path.join(d, 'Sdn.exe'))) ?? null;
  return {
    isInstalled: Boolean(foundDir),
    installDir: foundDir,
    version: foundDir ? (version ?? '1.0.0') : null,
    hasUserData,
    userDataDir,
    backupDir: prefs.backupDir || null,
  };
}

export async function getInstallerDefaults(): Promise<InstallerDefaults> {
  const localApp = process.env.LOCALAPPDATA || path.join(app.getPath('home'), 'AppData', 'Local');
  const existing = await detectExistingInstall();
  const docs = app.getPath('documents');
  return {
    installDir: existing.installDir ?? path.join(localApp, 'Programs', 'Sdn'),
    backupDir: existing.backupDir ?? path.join(docs, 'Sdn Backups'),
    existing,
  };
}

function escapePs(v: string): string {
  return v.replace(/'/g, "''");
}

function copyDirSync(src: string, dest: string): void {
  const prevNoAsar = (process as NodeJS.Process & { noAsar?: boolean }).noAsar;
  (process as NodeJS.Process & { noAsar?: boolean }).noAsar = true;
  try {
    fs.mkdirSync(dest, { recursive: true });
    for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
      const s = path.join(src, entry.name);
      const d = path.join(dest, entry.name);
      if (entry.isDirectory()) copyDirSync(s, d);
      else fs.copyFileSync(s, d);
    }
  } finally {
    (process as NodeJS.Process & { noAsar?: boolean }).noAsar = prevNoAsar;
  }
}

export async function runInstall(
  payload: InstallerOptionsPayload,
  setupSrcDir: string,
  emit: (ev: InstallerProgressEvent) => void,
): Promise<void> {
  const installDir = path.resolve(payload.installDir);
  emit({ pct: 12, stepAr: 'جاري التحقق من العمليات النشطة وتجهيز المسار...' });
  await runPs(`Get-Process -Name 'Sdn' -ErrorAction SilentlyContinue | Where-Object { $_.Id -ne ${process.pid} -and $_.Path -like '${escapePs(installDir)}*' } | Stop-Process -Force`);

  emit({ pct: 32, stepAr: 'جاري نسخ ملفات نظام سدن الأساسية...' });
  const srcRoot = fs.existsSync(path.join(setupSrcDir, 'Sdn.exe')) ? setupSrcDir : path.dirname(app.getPath('exe'));
  copyDirSync(srcRoot, installDir);

  emit({ pct: 62, stepAr: 'جاري تسجيل اختصارات النظام وإعدادات ويندوز...' });
  const exePath = path.join(installDir, 'Sdn.exe');
  const iconPath = path.join(installDir, 'resources', 'icon.ico');
  const iconArg = fs.existsSync(iconPath) ? iconPath : exePath;
  const desktopLnk = path.join(app.getPath('desktop'), 'سدن.lnk');
  const startDir = path.join(app.getPath('appData'), 'Microsoft', 'Windows', 'Start Menu', 'Programs', 'Sdn');
  fs.mkdirSync(startDir, { recursive: true });
  const psLines = [`$ws = New-Object -ComObject WScript.Shell`];
  if (payload.createDesktopShortcut) {
    psLines.push(`$s1 = $ws.CreateShortcut('${escapePs(desktopLnk)}'); $s1.TargetPath = '${escapePs(exePath)}'; $s1.WorkingDirectory = '${escapePs(installDir)}'; $s1.IconLocation = '${escapePs(iconArg)}'; $s1.Save()`);
  }
  if (payload.createStartMenuShortcut) {
    const startLnk = path.join(startDir, 'سدن.lnk');
    const unLnk = path.join(startDir, 'إلغاء تثبيت سدن.lnk');
    psLines.push(`$s2 = $ws.CreateShortcut('${escapePs(startLnk)}'); $s2.TargetPath = '${escapePs(exePath)}'; $s2.WorkingDirectory = '${escapePs(installDir)}'; $s2.IconLocation = '${escapePs(iconArg)}'; $s2.Save()`);
    psLines.push(`$s3 = $ws.CreateShortcut('${escapePs(unLnk)}'); $s3.TargetPath = '${escapePs(exePath)}'; $s3.Arguments = '--sdn-uninstall'; $s3.WorkingDirectory = '${escapePs(installDir)}'; $s3.IconLocation = '${escapePs(iconArg)}'; $s3.Save()`);
  }
  await runPs(psLines.join('; '));

  const psReg = [
    `New-Item -Path 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\SdnStorageApp' -Force | Out-Null`,
    `Set-ItemProperty -Path 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\SdnStorageApp' -Name 'DisplayName' -Value 'سدن — نظام إدارة مخزون الألواح'`,
    `Set-ItemProperty -Path 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\SdnStorageApp' -Name 'DisplayVersion' -Value '${escapePs(app.getVersion())}'`,
    `Set-ItemProperty -Path 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\SdnStorageApp' -Name 'Publisher' -Value 'Sdn Systems'`,
    `Set-ItemProperty -Path 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\SdnStorageApp' -Name 'InstallLocation' -Value '${escapePs(installDir)}'`,
    `Set-ItemProperty -Path 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\SdnStorageApp' -Name 'DisplayIcon' -Value '${escapePs(iconArg)}'`,
    `Set-ItemProperty -Path 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\SdnStorageApp' -Name 'UninstallString' -Value '"${escapePs(exePath)}" --sdn-uninstall'`,
    payload.runAtStartup
      ? `Set-ItemProperty -Path 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Run' -Name 'SdnStorageApp' -Value '"${escapePs(exePath)}"'`
      : `Remove-ItemProperty -Path 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Run' -Name 'SdnStorageApp' -ErrorAction SilentlyContinue`,
  ];
  await runPs(psReg.join('; '));

  emit({ pct: 84, stepAr: 'جاري حفظ التفضيلات وتأمين ملفات البيانات...' });
  const backupDir = path.resolve(payload.backupDir || path.join(app.getPath('documents'), 'Sdn Backups'));
  fs.mkdirSync(backupDir, { recursive: true });
  saveAppPreferences({
    companyName: payload.companyName.trim(),
    companyPhone: payload.companyPhone.trim(),
    backupDir,
    defaultTheme: payload.defaultTheme,
    autoBackupOnExit: payload.autoBackupOnExit,
    firstSetupDone: true,
  }, backupDir);
  if (payload.validatedImport?.valid && fs.existsSync(payload.validatedImport.filePath)) {
    stagePendingImport(payload.validatedImport.filePath, {
      kind: payload.validatedImport.kind,
      originalName: payload.validatedImport.fileName,
      summaryAr: payload.validatedImport.summaryAr,
      createdAt: new Date().toISOString(),
    });
  }
  emit({ pct: 100, stepAr: 'اكتمل تثبيت نظام سدن بنجاح' });
}

export async function runUninstall(opts: { installDir: string; keepData: boolean }, emit: (ev: InstallerProgressEvent) => void): Promise<void> {
  const installDir = path.resolve(opts.installDir);
  emit({ pct: 20, stepAr: 'جاري إيقاف أي نسخة قيد التشغيل...' });
  await runPs(`Get-Process -Name 'Sdn' -ErrorAction SilentlyContinue | Where-Object { $_.Id -ne ${process.pid} } | Stop-Process -Force`);

  emit({ pct: 45, stepAr: 'جاري إزالة الاختصارات وسجل الويندوز...' });
  const desktopLnk = path.join(app.getPath('desktop'), 'سدن.lnk');
  const startDir = path.join(app.getPath('appData'), 'Microsoft', 'Windows', 'Start Menu', 'Programs', 'Sdn');
  if (fs.existsSync(desktopLnk)) fs.rmSync(desktopLnk, { force: true });
  if (fs.existsSync(startDir)) fs.rmSync(startDir, { recursive: true, force: true });
  await runReg(['delete', RUN_REG_KEY, '/v', 'SdnStorageApp', '/f']);
  await runReg(['delete', UNINSTALL_REG_KEY, '/f']);

  emit({ pct: 75, stepAr: opts.keepData ? 'جاري إزالة ملفات البرنامج مع حفظ بياناتك بأمان...' : 'جاري مسح بيانات التطبيق وملفات التشغيل...' });
  if (!opts.keepData) {
    const userData = app.getPath('userData');
    for (const f of ['sdn-storage.db', 'sdn-storage.db-wal', 'sdn-storage.db-shm', 'sdn-preferences.json']) {
      const p = path.join(userData, f);
      if (fs.existsSync(p)) fs.rmSync(p, { force: true });
    }
    fs.rmSync(path.join(userData, 'installer-staging'), { recursive: true, force: true });
  }
  const runningInsideTarget = path.resolve(app.getPath('exe')).toLowerCase().startsWith(installDir.toLowerCase());
  if (!runningInsideTarget && fs.existsSync(installDir)) {
    fs.rmSync(installDir, { recursive: true, force: true });
  }
  emit({ pct: 100, stepAr: 'تم إلغاء تثبيت نظام سدن بنجاح' });
  if (runningInsideTarget) {
    spawn('powershell.exe', ['-NoProfile', '-WindowStyle', 'Hidden', '-Command', `Start-Sleep -Seconds 2; Remove-Item -LiteralPath '${escapePs(installDir)}' -Recurse -Force -ErrorAction SilentlyContinue`], { detached: true, stdio: 'ignore', windowsHide: true }).unref();
  }
}

export function finishInstallerLaunch(installDir: string, launchApp: boolean, tempExtractDir?: string | null): void {
  const exePath = path.join(path.resolve(installDir), 'Sdn.exe');
  if (launchApp && fs.existsSync(exePath)) {
    spawn(exePath, [], { detached: true, stdio: 'ignore', windowsHide: false }).unref();
  }
  if (tempExtractDir && tempExtractDir.toLowerCase().includes('sdnsetup')) {
    spawn('powershell.exe', ['-NoProfile', '-WindowStyle', 'Hidden', '-Command', `Start-Sleep -Seconds 3; Remove-Item -LiteralPath '${escapePs(tempExtractDir)}' -Recurse -Force -ErrorAction SilentlyContinue`], { detached: true, stdio: 'ignore', windowsHide: true }).unref();
  }
}

export async function applySilentAppUpdate(
  targetDir: string,
  setupSrcDir: string,
  tempExtractDir?: string | null,
): Promise<void> {
  const installDir = path.resolve(targetDir);
  await runPs(`Start-Sleep -Milliseconds 600; Get-Process -Name 'Sdn' -ErrorAction SilentlyContinue | Where-Object { $_.Id -ne ${process.pid} -and $_.Path -like '${escapePs(installDir)}*' } | Stop-Process -Force`);
  const srcRoot = fs.existsSync(path.join(setupSrcDir, 'Sdn.exe')) ? setupSrcDir : path.dirname(app.getPath('exe'));
  copyDirSync(srcRoot, installDir);
  const ver = app.getVersion();
  await runPs(`if (Test-Path 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\SdnStorageApp') { Set-ItemProperty -Path 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\SdnStorageApp' -Name 'DisplayVersion' -Value '${escapePs(ver)}' }`);
  finishInstallerLaunch(installDir, true, tempExtractDir);
}
