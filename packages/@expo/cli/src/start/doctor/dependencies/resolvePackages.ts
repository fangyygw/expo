import JsonFile from '@expo/json-file';
import resolveFrom from 'resolve-from';
import semver from 'semver';

import { CommandError } from '../../../utils/errors';

async function readInstalledPackageAsync(
  projectRoot: string,
  packageName: string
): Promise<{ name?: string; version: string }> {
  let packageJsonPath: string | undefined;
  try {
    packageJsonPath = resolveFrom(projectRoot, `${packageName}/package.json`);
  } catch (error: any) {
    // This is a workaround for packages using `exports`. If this doesn't
    // include `package.json`, we have to use the error message to get the location.
    if (error.code === 'ERR_PACKAGE_PATH_NOT_EXPORTED') {
      packageJsonPath = error.message.match(/("exports"|defined) in (.*)$/i)?.[2];
    }
  }
  if (!packageJsonPath) {
    throw new CommandError(
      'PACKAGE_NOT_FOUND',
      `"${packageName}" is added as a dependency in your project's package.json but it doesn't seem to be installed. Run "npm install", or the equivalent for your package manager, and try again.`
    );
  }
  return JsonFile.readAsync<{ name?: string; version: string }>(packageJsonPath);
}

export async function resolvePackageVersionAsync(projectRoot: string, packageName: string) {
  return (await readInstalledPackageAsync(projectRoot, packageName)).version;
}

export async function resolveAllPackageInfoAsync(projectRoot: string, packages: string[]) {
  return Object.fromEntries(
    await Promise.all(
      packages.map(
        async (name) => [name, await readInstalledPackageAsync(projectRoot, name)] as const
      )
    )
  );
}

export async function resolveAllPackageVersionsAsync(projectRoot: string, packages: string[]) {
  const resolvedPackages = await resolveAllPackageInfoAsync(projectRoot, packages);
  return Object.fromEntries(
    Object.entries(resolvedPackages).map(([key, info]) => [key, info.version])
  );
}

/**
 * Determine if the project has a `expo@canary` version installed.
 * This means that an unsable version is used, without the API knowing the exact packages.
 * Since this may be called during, or before, packages are installed, we also need to test on `package.json`.
 * Note, this returns `false` for beta releases.
 */
export async function hasExpoCanaryAsync(projectRoot: string) {
  let expoVersion = '';

  try {
    // Resolve installed `expo` version first
    expoVersion = await resolvePackageVersionAsync(projectRoot, 'expo');
  } catch (error: any) {
    if (error.code !== 'PACKAGE_NOT_FOUND') {
      throw error;
    }

    // Resolve through project `package.json`
    const packageJson = await JsonFile.readAsync<{ dependencies?: Record<string, string> }>(
      resolveFrom(projectRoot, './package.json')
    );
    expoVersion = packageJson.dependencies?.expo ?? '';
  }

  if (expoVersion === 'canary') {
    return true;
  }

  const prerelease = semver.prerelease(expoVersion) || [];
  return !!prerelease.some((segment) => typeof segment === 'string' && segment.includes('canary'));
}
