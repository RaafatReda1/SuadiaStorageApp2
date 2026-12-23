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

const config: ForgeConfig = {
  packagerConfig: {
    asar: true,
    icon: path.resolve(process.cwd(), 'assets', 'icon'),
    extraResource: ['MainAppFormula..xlsx', 'assets/icon.ico', 'assets/icon.png'],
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
      fs.cpSync(path.join(srcDir, 'lib'), path.join(destDir, 'lib'), { recursive: true });
      fs.cpSync(path.join(srcDir, 'prebuilds'), path.join(destDir, 'prebuilds'), { recursive: true });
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
