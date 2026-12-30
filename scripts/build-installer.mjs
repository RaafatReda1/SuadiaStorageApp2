import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const pkgVersion = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')).version || '1.0.0';
const outDir = path.join(root, 'out', 'Sdn-win32-x64');
const releaseDir = path.join(root, 'release');
const tmpDir = path.join(root, 'build-tmp');
const payloadZip = path.join(tmpDir, 'sdn-app.zip');
const stubExe = path.join(tmpDir, 'SdnBootstrapper.exe');
const finalExe = path.join(releaseDir, `Sdn-Setup-${pkgVersion}.exe`);
const iconPath = path.join(root, 'assets', 'icon.ico');
const cscPath = 'C:\\Windows\\Microsoft.NET\\Framework64\\v4.0.30319\\csc.exe';

function log(msg) {
  console.log(`[Sdn Builder] ${msg}`);
}

function escapePs(v) {
  return v.replace(/'/g, "''");
}

const cacheDir = path.join(root, '.electron-cache');
const electronZip = path.join(cacheDir, 'electron-v45.8.2-win32-x64.zip');
const electronDist = path.join(root, 'node_modules', 'electron', 'dist');
if (!fs.existsSync(electronZip) && fs.existsSync(electronDist)) {
  log('0/4 Preparing offline Electron binary cache...');
  fs.mkdirSync(cacheDir, { recursive: true });
  execFileSync(
    'powershell.exe',
    [
      '-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-Command',
      `Add-Type -AssemblyName System.IO.Compression.FileSystem; [System.IO.Compression.ZipFile]::CreateFromDirectory('${escapePs(electronDist)}', '${escapePs(electronZip)}', [System.IO.Compression.CompressionLevel]::Fastest, $false)`,
    ],
    { stdio: 'inherit' },
  );
}

log('1/4 Packaging Electron application (electron-forge package)...');
execFileSync('npx.cmd', ['electron-forge', 'package'], { stdio: 'inherit', cwd: root, shell: true });
if (!fs.existsSync(path.join(outDir, 'Sdn.exe'))) {
  throw new Error(`Packaged Sdn.exe not found in ${outDir}`);
}

fs.rmSync(tmpDir, { recursive: true, force: true });
fs.mkdirSync(tmpDir, { recursive: true });
fs.mkdirSync(releaseDir, { recursive: true });

log('2/4 Compressing clean production payload...');
execFileSync(
  'powershell.exe',
  [
    '-NoProfile',
    '-NonInteractive',
    '-ExecutionPolicy',
    'Bypass',
    '-Command',
    `Add-Type -AssemblyName System.IO.Compression.FileSystem; [System.IO.Compression.ZipFile]::CreateFromDirectory('${escapePs(outDir)}', '${escapePs(payloadZip)}', [System.IO.Compression.CompressionLevel]::Optimal, $false)`,
  ],
  { stdio: 'inherit' },
);

log('3/4 Compiling native Windows bootstrapper stub...');
if (!fs.existsSync(cscPath)) throw new Error(`.NET C# compiler not found at ${cscPath}`);
const cscArgs = [
  '/nologo',
  '/target:winexe',
  '/optimize+',
  `/out:${stubExe}`,
  ...(fs.existsSync(iconPath) ? [`/win32icon:${iconPath}`] : []),
  '/r:System.Drawing.dll',
  '/r:System.Windows.Forms.dll',
  '/r:System.IO.Compression.dll',
  '/r:System.IO.Compression.FileSystem.dll',
  path.join(root, 'scripts', 'SdnBootstrapper.cs'),
];
execFileSync(cscPath, cscArgs, { stdio: 'inherit' });

log('4/4 Assembling single-file installer release/Sdn-Setup-1.0.0.exe...');
const stubBuf = fs.readFileSync(stubExe);
const zipStat = fs.statSync(payloadZip);
const footer = Buffer.alloc(16);
footer.writeBigInt64LE(BigInt(zipStat.size), 0);
footer.write('SDNZIP01', 8, 'ascii');

const outStream = fs.createWriteStream(finalExe);
await new Promise((resolve, reject) => {
  outStream.on('error', reject);
  outStream.on('finish', resolve);
  outStream.write(stubBuf);
  const readZip = fs.createReadStream(payloadZip);
  readZip.on('error', reject);
  readZip.on('end', () => {
    outStream.write(footer);
    outStream.end();
  });
  readZip.pipe(outStream, { end: false });
});

fs.rmSync(tmpDir, { recursive: true, force: true });
const mb = (fs.statSync(finalExe).size / (1024 * 1024)).toFixed(1);
log(`SUCCESS: Created ${finalExe} (${mb} MB)`);
