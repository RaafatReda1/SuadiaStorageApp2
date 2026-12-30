import fs from 'node:fs';
import path from 'node:path';
import type { ForgeConfig } from '@electron-forge/shared-types';
import { MakerSquirrel } from '@electron-forge/maker-squirrel';
import { MakerZIP } from '@electron-forge/maker-zip';
import { MakerDeb } from '@electron-forge/maker-deb';
import { MakerRpm } from '@electron-forge/maker-rpm';
import { VitePlugin } from '@electron-forge/plugin-vite';
import { AutoUnpackNativesPlugin } from '@electron-forge/plugin-auto-unpack-natives';
import { FusesPlugin } from '@electron-forge/plugin-fuses';
import { FuseV1Options, FuseVersion } from '@electron/fuses';

function findCachedElectronZipDir(): string | undefined {
  const localWorkspaceCache = path.join(process.cwd(), '.electron-cache');
  if (fs.existsSync(path.join(localWorkspaceCache, 'electron-v45.8.2-win32-x64.zip'))) {
    return localWorkspaceCache;
  }
  const cacheRoot = path.join(process.env.LOCALAPPDATA || '', 'electron', 'Cache');
  if (!fs.existsSync(cacheRoot)) return undefined;
  for (const sub of fs.readdirSync(cacheRoot, { withFileTypes: true })) {
    if (!sub.isDirectory()) continue;
    const dir = path.join(cacheRoot, sub.name);
    if (fs.existsSync(path.join(dir, 'electron-v45.8.2-win32-x64.zip'))) return dir;
  }
  return undefined;
}

const cachedZipDir = findCachedElectronZipDir();

const config: ForgeConfig = {
  packagerConfig: {
    name: 'Sdn',
    executableName: 'Sdn',
    asar: true,
    icon: path.resolve(process.cwd(), 'assets', 'icon'),
    extraResource: ['assets/icon.ico', 'assets/icon.png'],
    ...(cachedZipDir ? { electronZipDir: cachedZipDir } : {}),
  },
  rebuildConfig: {
    ignoreModules: ['better-sqlite3'],
  },
  hooks: {
    packageAfterCopy: async (_forgeConfig, buildPath) => {
      const srcDir = path.resolve(process.cwd(), 'node_modules', 'better-sqlite3');
      const destDir = path.join(buildPath, 'node_modules', 'better-sqlite3');
      fs.mkdirSync(destDir, { recursive: true });
      fs.cpSync(path.join(srcDir, 'package.json'), path.join(destDir, 'package.json'));
      if (fs.existsSync(path.join(srcDir, 'lib'))) {
        fs.cpSync(path.join(srcDir, 'lib'), path.join(destDir, 'lib'), { recursive: true });
      }
      if (fs.existsSync(path.join(srcDir, 'prebuilds'))) {
        fs.cpSync(path.join(srcDir, 'prebuilds'), path.join(destDir, 'prebuilds'), { recursive: true });
      }
      if (fs.existsSync(path.join(srcDir, 'build', 'Release'))) {
        fs.cpSync(path.join(srcDir, 'build', 'Release'), path.join(destDir, 'build', 'Release'), { recursive: true });
      }
    },
  },
  makers: [
    new MakerSquirrel({
      setupIcon: path.resolve(process.cwd(), 'assets', 'icon.ico'),
    }),
    new MakerZIP({}, ['darwin']),
    new MakerRpm({}),
    new MakerDeb({}),
  ],
  plugins: [
    new AutoUnpackNativesPlugin({}),
    new VitePlugin({
      build: [
        {
          entry: 'src/main.ts',
          config: 'vite.main.config.mts',
          target: 'main',
        },
        {
          entry: 'src/preload.ts',
          config: 'vite.preload.config.mts',
          target: 'preload',
        },
      ],
      renderer: [
        {
          name: 'main_window',
          config: 'vite.renderer.config.mts',
        },
      ],
    }),
    new FusesPlugin({
      version: FuseVersion.V1,
      [FuseV1Options.RunAsNode]: false,
      [FuseV1Options.EnableCookieEncryption]: true,
      [FuseV1Options.EnableNodeOptionsEnvironmentVariable]: false,
      [FuseV1Options.EnableNodeCliInspectArguments]: false,
      [FuseV1Options.EnableEmbeddedAsarIntegrityValidation]: true,
      [FuseV1Options.OnlyLoadAppFromAsar]: true,
    }),
  ],
};

export default config;
