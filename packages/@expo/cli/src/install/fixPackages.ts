import type * as PackageManager from '@expo/package-manager';
import chalk from 'chalk';

import { applyPluginsAsync } from './applyPlugins';
import { applyHarmonyUpdatesAsync } from './harmonyUpdates';
import { installExpoPackageAsync } from './installExpoPackage';
import * as Log from '../log';
import { getHarmonyScope, parseHarmonyAlias } from '../start/doctor/dependencies/harmonyVersions';
import { getOperationLog } from '../start/doctor/dependencies/getVersionedPackages';
import type { getVersionedDependenciesAsync } from '../start/doctor/dependencies/validateDependenciesVersions';
import { groupBy } from '../utils/array';

/**
 * Given a list of incompatible packages, installs the correct versions of the packages with the package manager used for the project.
 */
export async function fixPackagesAsync(
  projectRoot: string,
  {
    packages,
    packageManager,
    sdkVersion,
    packageManagerArguments,
  }: {
    packages: Awaited<ReturnType<typeof getVersionedDependenciesAsync>>;
    /** Package manager to use when installing the versioned packages. */
    packageManager: PackageManager.NodePackageManager;
    /**
     * SDK to version `packages` for.
     * @example '44.0.0'
     */
    sdkVersion: string;
    /**
     * Extra parameters to pass to the `packageManager` when installing versioned packages.
     * @example ['--no-save']
     */
    packageManagerArguments: string[];
  }
): Promise<void> {
  if (!packages.length) {
    return;
  }

  const scope = getHarmonyScope(projectRoot);
  if (scope) {
    const revisions = packages.filter(
      (dep) =>
        parseHarmonyAlias(dep.expectedVersionOrRange) ||
        (dep.packageName.startsWith(scope + '/') && /-oh\.\d+$/.test(dep.expectedVersionOrRange))
    );
    if (revisions.length) {
      Log.log('Updating SDK revisions: ' + revisions.map((dep) => dep.packageName).join(', '));
      await applyHarmonyUpdatesAsync(
        projectRoot,
        packageManager,
        revisions,
        packageManagerArguments
      );
      packages = packages.filter((dep) => !revisions.includes(dep));
      if (!packages.length) return;
    }
  }

  const { dependencies = [], devDependencies = [] } = groupBy(packages, (dep) => dep.packageType);
  const versioningMessages = getOperationLog({
    othersCount: 0, // All fixable packages are versioned
    nativeModulesCount: packages.length,
    sdkVersion,
  });

  // display all packages to update, including expo package
  Log.log(
    chalk`\u203A Installing ${
      versioningMessages.length ? versioningMessages.join(' and ') + ' ' : ''
    }using {bold ${packageManager.name}}`
  );

  // if updating expo package, install this first, then run expo install --fix again under new version
  const expoDep = dependencies.find((dep) => dep.packageName === 'expo');
  if (expoDep) {
    await installExpoPackageAsync(projectRoot, {
      packageManager,
      packageManagerArguments,
      expoPackageToInstall: `expo@${expoDep.expectedVersionOrRange}`,
      followUpCommandArgs: ['--fix'],
    });
    // follow-up commands will be spawned in a detached process, so return immediately
    return;
  }

  if (dependencies.length) {
    const versionedPackages = dependencies.map(
      (dep) => `${dep.packageName}@${dep.expectedVersionOrRange}`
    );

    await packageManager.addAsync([...packageManagerArguments, ...versionedPackages]);

    const names = dependencies.map((dep) => dep.packageName);
    if (getHarmonyScope(projectRoot)) {
      // pnpm can replace the symlinks resolved during validation. A fresh Node
      // resolver avoids loading config plugins from the old virtual store path.
      const { default: spawnAsync } = await import('@expo/spawn-async');
      await spawnAsync(
        process.execPath,
        [
          '-e',
          'require(process.argv[1]).applyPluginsAsync(process.cwd(), process.argv.slice(2)).catch(error => { console.error(error); process.exitCode = 1; })',
          require.resolve('./applyPlugins'),
          ...names,
        ],
        { cwd: projectRoot, stdio: 'inherit' }
      );
    } else {
      await applyPluginsAsync(projectRoot, names);
    }
  }

  if (devDependencies.length) {
    await packageManager.addDevAsync([
      ...packageManagerArguments,
      ...devDependencies.map((dep) => `${dep.packageName}@${dep.expectedVersionOrRange}`),
    ]);
  }
}
