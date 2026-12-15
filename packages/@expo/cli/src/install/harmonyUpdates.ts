import type { PackageJSONConfig } from '@expo/config';
import JsonFile from '@expo/json-file';
import type { NodePackageManager } from '@expo/package-manager';
import spawnAsync from '@expo/spawn-async';
import fs from 'node:fs';
import path from 'node:path';
import npmPackageArg from 'npm-package-arg';
import resolveFrom from 'resolve-from';

import { getCombinedKnownVersionsAsync } from '../start/doctor/dependencies/getVersionedPackages';
import {
  compatibleRevision,
  getHarmonyScope,
  getInstallSpec,
  parseHarmonyAlias,
  revisionRange,
} from '../start/doctor/dependencies/harmonyVersions';
import type { IncorrectDependency } from '../start/doctor/dependencies/validateDependenciesVersions';
import { env } from '../utils/env';
import { CommandError } from '../utils/errors';

type Manifest = PackageJSONConfig & { pnpm?: { overrides?: Record<string, string> } };
type Alias = NonNullable<ReturnType<typeof parseHarmonyAlias>>;
type Change = Omit<IncorrectDependency, 'actualVersion'>;

function local(spec?: string) {
  return /^(?:workspace|file|link|portal):/.test(spec ?? '');
}

function canQuery(pkg: Manifest) {
  return (
    !env.EXPO_OFFLINE &&
    process.env.npm_config_offline !== 'true' &&
    !local(pkg.dependencies?.expo) &&
    !local(pkg.pnpm?.overrides?.expo)
  );
}

export function newestRevision(versions: string[], minimum: string) {
  let latest: string | undefined;
  for (const version of versions) {
    if (typeof version === 'string' && compatibleRevision(version, latest ?? minimum)) {
      latest = version;
    }
  }
  return latest;
}

// Query the actual scoped package. A package published only under "next" has no
// "latest" tag. Ask for versions in this upstream release, independent of tags.
async function lookup(projectRoot: string, alias: Alias): Promise<string> {
  const range = revisionRange(alias.version);
  try {
    const { stdout } = await spawnAsync(
      process.platform === 'win32' ? 'npm.cmd' : 'npm',
      [
        'view',
        alias.target + '@' + range,
        'version',
        '--json',
        '--prefer-online',
        '--fetch-retries=1',
        '--fetch-retry-mintimeout=500',
        '--fetch-timeout=10000',
      ],
      { cwd: projectRoot, stdio: 'pipe' }
    );
    const output = JSON.parse(stdout);
    const latest = newestRevision(Array.isArray(output) ? output : [output], alias.version);
    if (latest) return latest;
  } catch {
    // Registry failures must not be reported as "up to date".
  }
  throw new CommandError(
    'HARMONY_REGISTRY',
    'Unable to resolve ' +
      alias.target +
      '@' +
      range +
      '. Check npm registry access or set EXPO_OFFLINE=1 for local validation.'
  );
}

async function mapUpdates<T, U extends Change>(
  items: T[],
  resolve: (item: T) => Promise<U | undefined>
) {
  const updates: U[] = [];
  for (let i = 0; i < items.length; i += 4) {
    const batch = await Promise.all(items.slice(i, i + 4).map(resolve));
    for (const change of batch) if (change) updates.push(change);
  }
  return updates;
}

// Only visit installed SDK dependencies. A generated pnpm.overrides contains
// every SDK package, even if the project uses only a handful of them.
function installedModules(root: string, pkg: Manifest, specs: Record<string, string>) {
  const direct = { ...pkg.dependencies, ...pkg.devDependencies };
  const seen = new Set<string>();
  const installed = new Map<string, string>();
  function visit(parent: string, key: string) {
    const alias = parseHarmonyAlias(specs[key]);
    if (!alias || local(direct[key]) || local(pkg.pnpm?.overrides?.[key])) return;
    const file = resolveFrom.silent(parent, key + '/package.json');
    if (!file || seen.has(file)) return;
    seen.add(file);
    const info = JsonFile.read<Manifest>(file);
    if (info.name !== alias.target || !info.version) return;
    const previous = installed.get(key);
    if (!previous || compatibleRevision(previous, info.version)) {
      installed.set(key, info.version);
    }
    for (const child of Object.keys({ ...info.dependencies, ...info.optionalDependencies })) {
      if (!Object.hasOwn(direct, child)) visit(path.dirname(file), child);
    }
  }
  for (const name of Object.keys(direct)) visit(root, name);
  return installed;
}

// Called only for an explicit install --check/--fix, never on start, build or doctor.
export async function checkHarmonyUpdatesAsync(
  root: string,
  pkg: Manifest,
  sdkVersion: string,
  requested: string[],
  invalid: IncorrectDependency[]
): Promise<IncorrectDependency[]> {
  if (!getHarmonyScope(root) || !canQuery(pkg)) return invalid;
  const specs = await getCombinedKnownVersionsAsync({ projectRoot: root, sdkVersion });
  const excluded = new Set(
    (pkg.expo?.install?.exclude ?? []).map((arg: string) => npmPackageArg(arg).name)
  );
  const managed = installedModules(root, pkg, specs);
  const updates = await mapUpdates(
    [...managed],
    async ([key, actualVersion]): Promise<IncorrectDependency | undefined> => {
      const alias = parseHarmonyAlias(specs[key])!;
      if (requested.length && !requested.includes(key) && !requested.includes(alias.target)) return;
      if (excluded.has(key) || excluded.has(alias.target)) return;
      const transitive = !pkg.dependencies?.[key] && !pkg.devDependencies?.[key];
      if (transitive && parseHarmonyAlias(pkg.pnpm?.overrides?.[key])?.target !== alias.target)
        return;
      const latest = await lookup(root, alias);
      if (compatibleRevision(actualVersion, latest)) return;
      const spec = getInstallSpec(pkg, key, specs[key]!, latest);
      return {
        packageName: key,
        packageType: pkg.devDependencies?.[key] ? 'devDependencies' : 'dependencies',
        expectedVersionOrRange: spec,
        actualVersion,
        ...(transitive && { transitive: true }),
      };
    }
  );
  const updated = new Set(updates.map((d) => d.packageName));
  return [...invalid.filter((d) => !updated.has(d.packageName)), ...updates];
}

export async function resolveHarmonyInstallAsync(
  root: string,
  pkg: Manifest,
  sdkVersion: string,
  names: string[],
  dev: boolean
) {
  if (!getHarmonyScope(root) || !canQuery(pkg)) return [];
  const specs = await getCombinedKnownVersionsAsync({ projectRoot: root, sdkVersion });
  return mapUpdates(names, async (input): Promise<Change | undefined> => {
    const { name, rawSpec, type } = npmPackageArg(input);
    if (!name) return;
    const alias = parseHarmonyAlias(specs[name]);
    if (
      !alias ||
      local(pkg.pnpm?.overrides?.[name]) ||
      local(pkg.dependencies?.[name] ?? pkg.devDependencies?.[name])
    )
      return;
    const explicit = rawSpec !== '*' && rawSpec !== '';
    if (explicit && type !== 'version') return;
    const selected = explicit ? rawSpec : await lookup(root, alias);
    if (!compatibleRevision(selected, alias.version)) {
      throw new CommandError(
        'HARMONY_REVISION',
        'Expected ' + alias.target + '@' + revisionRange(alias.version)
      );
    }
    // A lagging registry mirror must not downgrade a newer installed revision.
    const file = resolveFrom.silent(root, name + '/package.json');
    const current = file && JsonFile.read<Manifest>(file);
    const version =
      !explicit &&
      current &&
      current.name === alias.target &&
      current.version &&
      compatibleRevision(current.version, selected)
        ? current.version
        : selected;
    const spec = getInstallSpec(pkg, name, specs[name]!, version);
    return {
      packageName: name,
      packageType: dev || pkg.devDependencies?.[name] ? 'devDependencies' : 'dependencies',
      expectedVersionOrRange: spec,
    };
  });
}

// One install updates the direct specs, existing overrides and lockfile together.
// Avoid pnpm add rewriting a prerelease alias to a caret range or promoting a
// transitive dependency to a top-level dependency.
export async function applyHarmonyUpdatesAsync(
  root: string,
  manager: NodePackageManager,
  changes: Change[],
  args: string[]
) {
  if (!changes.length) return;
  const manifest = path.join(root, 'package.json');
  const lock = path.join(root, manager.lockFile);
  const original = fs.readFileSync(manifest);
  const savedLock = fs.existsSync(lock) ? fs.readFileSync(lock) : undefined;
  const pkg: Manifest = JSON.parse(original.toString());
  const overrides = pkg.pnpm?.overrides;
  for (const {
    packageName: name,
    expectedVersionOrRange: spec,
    packageType,
    transitive,
  } of changes) {
    if (!transitive) {
      const section = (pkg[packageType] ??= {});
      section[name] = spec;
    }
    const alias = parseHarmonyAlias(spec);
    if (overrides && alias && parseHarmonyAlias(overrides[name])?.target === alias.target) {
      overrides[name] = spec;
    }
  }
  try {
    await JsonFile.writeAsync(manifest, pkg);
    await manager.installAsync([...args]);
  } catch (error) {
    fs.writeFileSync(manifest, original);
    if (savedLock) fs.writeFileSync(lock, savedLock);
    else if (fs.existsSync(lock)) fs.unlinkSync(lock);
    throw error;
  }
}
