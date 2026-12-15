import JsonFile from '@expo/json-file';
import spawnAsync from '@expo/spawn-async';
import chalk from 'chalk';
import fs from 'node:fs/promises';
import path from 'node:path';

import { EXPO_DIR } from '../../Constants';
import logger from '../../Logger';
import type { Package } from '../../Packages';
import { nativeDependency } from '../androidModules';

const { green, yellow } = chalk;

type Dependencies = Record<string, string>;

// Keep the existing import key when an SDK package is already linked. Adding its
// scoped npm name as a second key registers two Gradle projects for one directory.
export function missingNativeDependencies(
  packages: Pick<Package, 'packageJson' | 'packageName'>[],
  dependencies: Dependencies,
  devDependencies: Dependencies
) {
  const missing = new Map<string, string>();
  for (const pkg of packages) {
    const { name, spec } = nativeDependency(pkg);
    if (!(name in dependencies) && !(name in devDependencies)) {
      missing.set(name, spec);
    }
  }
  return missing;
}

// The extra dependencies are needed only while Gradle is running. A failed
// publish must not leave temporary manifest or lockfile edits that block retry.
export async function withBareExpoDependenciesAsync(
  packages: Package[],
  build: () => Promise<void>
) {
  const manifest = path.join(EXPO_DIR, 'apps/bare-expo/package.json');
  const lock = path.join(EXPO_DIR, 'pnpm-lock.yaml');
  const original = await fs.readFile(manifest);
  const pkg = JSON.parse(original.toString());
  const deps = pkg.dependencies ?? {};
  const missing = missingNativeDependencies(packages, deps, pkg.devDependencies ?? {});
  if (!missing.size) return build();

  logger.info('\n📦 Adding missing native packages to bare-expo...');
  for (const [name, spec] of missing) {
    logger.log('  ', green('+'), yellow(name));
    deps[name] = spec;
  }
  pkg.dependencies = Object.fromEntries(
    Object.entries(deps).sort(([a], [b]) => a.localeCompare(b))
  );
  const originalLock = await fs.readFile(lock);
  try {
    await JsonFile.writeAsync(manifest, pkg);
    await spawnAsync(
      'pnpm',
      ['--filter', 'bare-expo', 'install', '--no-frozen-lockfile', '--ignore-scripts'],
      { cwd: EXPO_DIR, stdio: 'inherit' }
    );
    await build();
  } finally {
    await fs.writeFile(manifest, original);
    await fs.writeFile(lock, originalLock);
  }
}
