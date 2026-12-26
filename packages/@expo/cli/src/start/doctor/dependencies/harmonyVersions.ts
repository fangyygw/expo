import type { PackageJSONConfig } from '@expo/config';
import JsonFile from '@expo/json-file';
import resolveFrom from 'resolve-from';

// A companion overlay targets the source files of one upstream release.
// Use the same SDK catalog as sync(), including modules missing from bundledNativeModules.
export function getCompanionVersions(projectRoot: string): Record<string, string> | null {
  const { entry, readCatalog } = require('../../../run/harmony/companion.cjs');
  const sdk = entry(projectRoot);
  if (!sdk) return null;
  const modules: Record<string, { version: string }> = readCatalog(sdk).modules;
  const versions: Record<string, string> = Object.create(null);
  for (const [name, record] of Object.entries(modules)) {
    versions[name] =
      name === 'expo' ? 'npm:' + sdk.pkg.name + '@' + sdk.pkg.version : record.version;
  }
  return versions;
}

const revisions: {
  parseHarmonyAlias: (spec?: string) => { target: string; version: string } | undefined;
  compatibleRevision: (actual: string, minimum: string) => boolean;
  revisionRange: (minimum: string) => string;
} = require('../../../run/harmony/revisions.cjs');
export const { compatibleRevision, revisionRange, parseHarmonyAlias } = revisions;

// Detect the installed SDK, not the host OS or the platform being bundled.
// A linked CLI can also be used from an ordinary upstream Expo project.
export function getHarmonyScope(projectRoot: string): string | undefined {
  const file = resolveFrom.silent(projectRoot, 'expo/package.json');
  if (!file) return;
  const sdk = JsonFile.read<{ name?: string; harmony?: { alias?: string; companion?: number } }>(
    file
  );
  if (sdk.harmony?.companion === 1 || sdk.harmony?.alias !== 'expo') return;
  return require('../../../run/harmony/sdk-names.cjs').scopeOf(sdk.name, 'expo');
}

// A local SDK and a workspace both provide the same modules without a registry.
export function getInstallSpec(
  pkg: PackageJSONConfig,
  name: string,
  spec: string,
  requested?: string
): string {
  const alias = parseHarmonyAlias(spec);
  if (!alias) return requested || spec;
  const { target, version } = alias;
  const direct = name === target;
  if (!requested || requested === version) {
    const overrides = (pkg as { pnpm?: { overrides?: Record<string, string> } }).pnpm?.overrides;
    const local = overrides?.[name];
    if (local && /^(file|link|workspace|portal):/.test(local)) return local;
    const declared = pkg.dependencies?.[name] ?? pkg.devDependencies?.[name];
    if (declared && /^(file|link|workspace|portal):/.test(declared)) return declared;
    if (pkg.dependencies?.expo?.startsWith('workspace:')) {
      return direct ? 'workspace:*' : 'workspace:' + target + '@*';
    }
  }
  const range = requested || (spec.endsWith('@' + version) ? version : revisionRange(version));
  if (direct) return range;
  return 'npm:' + target + '@' + range;
}
