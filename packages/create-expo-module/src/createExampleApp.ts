import spawnAsync from '@expo/spawn-async';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

function supportsIgnoreScripts(manager: PackageManagerName): boolean {
  if (manager !== 'yarn') return true;
  try {
    const version = execFileSync('yarn', ['--version'], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
    return Number(version.split('.')[0]) < 2;
  } catch {
    return false;
  }
}

import { usesExpoUI } from './features';
import { bundledTemplate, templateMetadata } from './harmony';
import { installDependencies, type PackageManagerName } from './packageManager';
import type { SubstitutionData } from './types';
import { newStep } from './utils/ora';

// The bundled blank TypeScript app shares its dependencies with create-expo-oh.
// Keep the EJS-rendered App.tsx and link the new module from its parent folder.
export async function createExampleApp(
  data: SubstitutionData,
  targetDir: string,
  manager: PackageManagerName,
  install: boolean
) {
  const root = path.join(targetDir, 'example');
  const starter = path.join(bundledTemplate(), 'starter');
  const { app, aliases } = templateMetadata();
  const slug = data.project.slug.replace(/^@/, '').replaceAll('/', '-') + '-example';
  const id = 'com.example.' + slug.toLowerCase().replace(/[^a-z0-9]/g, '');
  const expo = {
    name: data.project.name + ' Example',
    slug,
    version: '1.0.0',
    scheme: slug,
    platforms: data.project.platforms.map((p) => (p === 'apple' ? 'ios' : p)),
    android: { package: id },
    ios: { bundleIdentifier: id },
    harmony: { bundleName: id, versionCode: 1 },
  };
  const dependencies = {
    ...app.dependencies,
    ...(usesExpoUI(data.project.features) ? { '@expo/ui': aliases['@expo/ui'] } : {}),
  };
  fs.mkdirSync(root, { recursive: true });
  const write = (name: string, value: object) =>
    fs.writeFileSync(path.join(root, name), JSON.stringify(value, null, 2) + '\n');
  write('package.json', {
    name: slug,
    private: true,
    version: '1.0.0',
    main: app.main,
    scripts: app.scripts,
    // Expo autolinking treats a directory with package.json as the module itself.
    // Also allow new local modules in the example's own modules directory.
    expo: { autolinking: { nativeModulesDir: '..', searchPaths: ['./modules'] } },
    packageManager: manager === 'pnpm' ? app.packageManager : undefined,
    dependencies,
    devDependencies: app.devDependencies,
    pnpm: app.pnpm,
  });
  write('app.json', { expo });
  for (const file of [app.main, '.pnpmfile.cjs', 'gitignore']) {
    fs.copyFileSync(
      path.join(starter, file),
      path.join(root, file === 'gitignore' ? '.gitignore' : file)
    );
  }
  fs.writeFileSync(path.join(root, '.npmrc'), 'auto-install-peers=false\nignore-workspace=true\n');
  if (!install) return;
  await newStep('Installing the example app', async (step) => {
    const installArgs = supportsIgnoreScripts(manager) ? ['--ignore-scripts'] : [];
    await installDependencies(manager, root, ...installArgs);
    step.succeed('Installed the example app');
  });
  const platforms = expo.platforms.filter((platform) => platform !== 'web');
  if (platforms.length === 0) return;
  await newStep('Prebuilding the example app', async (step) => {
    for (const platform of platforms) {
      await spawnAsync(
        process.execPath,
        ['node_modules/expo/bin/cli', 'prebuild', '--platform', platform, '--no-install'],
        {
          cwd: root,
          stdio: 'inherit',
        }
      );
    }
    step.succeed('Prebuilt the example app');
  });
  if (process.platform === 'darwin' && platforms.includes('ios')) {
    await newStep('Installing CocoaPods in the example app', async (step) => {
      await spawnAsync('pod', ['install'], { cwd: path.join(root, 'ios'), stdio: 'inherit' });
      step.succeed('Installed CocoaPods in the example app');
    });
  }
}
