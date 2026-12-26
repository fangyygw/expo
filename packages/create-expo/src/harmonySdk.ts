import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export const assets = path.resolve(__dirname, '../build/harmony');
type ManifestEntry = { name: string; version: string; file: string; sha256: string };
type Pins = Record<string, string>;

function readJSON(file: string) {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

export function resolveSdk(sdkDir?: string) {
  const aliases: Pins = readJSON(path.join(assets, 'aliases.json'));
  const scope = aliases.expo?.match(/^npm:(@[a-z0-9-]+)\/expo@/)?.[1];
  if (!scope) throw new Error('Missing Harmony SDK scope');
  const templates: Pins = {};
  if (!sdkDir) return { aliases, root: undefined, templates, scope };
  const root = fs.realpathSync(sdkDir);
  const manifest: Record<string, ManifestEntry> = readJSON(path.join(root, 'manifest.json'));
  const files: Pins = {};
  for (const [key, entry] of Object.entries(manifest)) {
    if (key === 'create-expo') continue;
    if (
      !/^(@[a-z0-9-]+\/)?[a-z0-9][a-z0-9._-]*$/.test(key) ||
      typeof entry?.file !== 'string' ||
      !/^npm\/[a-zA-Z0-9._-]+\.tgz$/.test(entry.file) ||
      (!(key === 'create-expo-nightly' && entry.name === 'create-expo-nightly-oh') &&
        entry.name !==
          (key === 'create-expo-module'
            ? 'create-expo-module-oh'
            : scope + '/' + key.replace(/^@expo\//, ''))) ||
      !/^\d+\.\d+\.\d+-oh\.\d+$/.test(entry.version)
    )
      throw new Error('Invalid Harmony SDK manifest entry for ' + key);
    const file = fs.realpathSync(path.join(root, entry.file));
    if (!file.startsWith(root + path.sep))
      throw new Error('SDK package outside release directory: ' + key);
    if (createHash('sha256').update(fs.readFileSync(file)).digest('hex') !== entry.sha256)
      throw new Error('Harmony SDK checksum mismatch (SHA-256) for ' + key);
    if (key.startsWith('expo-template-')) templates[key] = file;
    else files[key] = file;
  }
  if (!manifest.expo?.version?.startsWith('57.'))
    throw new Error('Expected a HarmonyOS release of Expo SDK 57');
  return { aliases: files, root, templates, scope };
}

type TemplatePackage = {
  name: string;
  version: string;
  harmony: { alias: string };
  packageManager: string;
  main: string;
  scripts: Pins;
  dependencies: Pins;
  devDependencies?: Pins;
  pnpm: { overrides: Pins };
};

// Registry templates and local tarballs have the same manifest. Only replace the
// selected SDK aliases, keeping the chosen template's JS and native peer versions.
export function applicationPackage(
  projectRoot: string,
  name: string,
  template: TemplatePackage,
  sdk: ReturnType<typeof resolveSdk>,
  dev: boolean
) {
  const overrides: Pins = { ...template.pnpm.overrides };
  const dependencies = { ...template.dependencies };
  const devDependencies = { ...template.devDependencies };
  const scripts = { ...template.scripts };
  if (dev) {
    const additional: string[] = readJSON(path.join(assets, 'dev-client.json'));
    for (const key of additional) dependencies[key] = overrides[key]!;
    for (const key of [
      'start',
      'harmony',
      'run:harmony',
      'build:harmony',
      'prebuild:harmony',
      'harmony:prebuild',
    ])
      scripts[key] += ' --dev-client';
  }
  for (const [key, value] of Object.entries(overrides)) {
    if (!value.startsWith('npm:')) continue;
    const spec = sdk.aliases[key];
    if (!spec) {
      if (Object.hasOwn(dependencies, key) || Object.hasOwn(devDependencies, key))
        throw new Error('Missing Harmony SDK dependency ' + key);
      delete overrides[key];
      continue;
    }
    overrides[key] = sdk.root
      ? 'file:' + path.relative(projectRoot, spec).split(path.sep).join('/')
      : spec;
    if (Object.hasOwn(dependencies, key)) dependencies[key] = overrides[key]!;
    if (Object.hasOwn(devDependencies, key)) devDependencies[key] = overrides[key]!;
  }
  return {
    name,
    private: true,
    version: '1.0.0',
    main: template.main,
    packageManager: template.packageManager,
    scripts,
    dependencies,
    ...(template.devDependencies ? { devDependencies } : {}),
    pnpm: { overrides },
  };
}
