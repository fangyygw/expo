import arg from 'arg';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { TarTypeFlag } from 'multitars';

import {
  sanitizeTemplateAsync,
  defaultRenameConfig,
  getTemplateFilesToRenameAsync,
  renameTemplateAppNameAsync,
} from './Template';
import { resolveProjectRootArgAsync } from './createAsync';
import { createEntryRenamer } from './createFileTransform';
import { generateAgentFiles } from './generateAgentFiles';
import { applicationPackage, assets, resolveSdk } from './harmonySdk';
import { promptTemplateAsync } from './legacyTemplates';
import { initGitRepoAsync } from './utils/git';
import { extractAsync } from './utils/tar';
import { extractLocalNpmTarballAsync } from './utils/npm';
import {
  resolvePackageManager,
  configurePackageManager,
  installDependenciesAsync,
} from './resolvePackageManager';

const upstream: Record<string, string> = JSON.parse(
  fs.readFileSync(path.join(assets, 'templates.json'), 'utf8')
);
const templates = [...Object.keys(upstream), 'battery'];
// The renderer and its assets are copied next to the ncc bundle. Resolve them
// with Node at runtime so the installed CLI uses its own snapshot.
const { prepareHostSkeleton } = process
  .getBuiltinModule('module')
  .createRequire(path.join(assets, 'host-template.cjs'))('./host-template.cjs');
const spec = {
  '--harmony': Boolean,
  '--dev-client': Boolean,
  '--sdk-dir': String,
  '--bundle-name': String,
  '--template': String,
  '-t': '--template',
  '--yes': Boolean,
  '-y': '--yes',
  '--no-install': Boolean,
  '--no-git': Boolean,
  '--no-agents-md': Boolean,
} as const;
function normalizeTemplate(template: string, scope: string) {
  if (template.startsWith('@') && !template.startsWith(scope + '/expo-template-'))
    throw new Error('Expected a Harmony template from ' + scope);
  const name = template
    .replace(/^(?:@[a-z0-9-]+\/)?expo-template-/, '')
    .replace(/@(?:sdk-)?57$/, '');
  const versioned = /^([a-z-]+)@(57\.\d+\.\d+)(?:-oh\.\d+)?$/.exec(name);
  if (versioned && upstream[versioned[1]!] === versioned[2]) return versioned[1]!;
  return name === 'harmony' ? 'default' : name;
}
function run(dir: string, command: string, args: string[]) {
  const processResult = spawnSync(command, args, { cwd: dir, stdio: 'inherit' });
  if (processResult.error) throw processResult.error;
  if (processResult.status !== 0)
    throw new Error(
      command + ' ' + args.join(' ') + ' failed. The project was kept in ' + dir + ' for retry.'
    );
}
function installLegacy(dir: string, dev: boolean, bare: boolean) {
  // pnpm overrides ensure transitive imports resolve to the same Harmony packages.
  // npm overrides do not accept these file aliases on all supported npm versions.
  // A new standalone app must not update a parent workspace's lockfile.
  const args = ['install', '--ignore-workspace', '--ignore-scripts'];
  if (process.env.EXPO_OFFLINE === '1') args.push('--offline');
  try {
    run(dir, process.platform === 'win32' ? 'pnpm.cmd' : 'pnpm', args);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
    run(dir, process.platform === 'win32' ? 'npm.cmd' : 'npm', [
      'exec',
      '--yes',
      '--package=pnpm@10.28.2',
      '--',
      'pnpm',
      ...args,
    ]);
  }
  if (bare) {
    const cli = path.join(dir, 'node_modules', 'expo', 'bin', 'cli');
    run(dir, process.execPath, [
      cli,
      'prebuild',
      '--platform',
      'harmony',
      '--no-install',
      ...(dev ? ['--dev-client'] : []),
    ]);
  }
}
function validateBundle(value: string) {
  if (
    !/^[a-zA-Z][a-zA-Z0-9_]*(?:\.[a-zA-Z0-9_]+)+$/.test(value) ||
    value.length < 7 ||
    value.length > 127
  )
    throw new Error(
      'Invalid HarmonyOS bundle name. Use a reverse domain such as com.example.myapp.'
    );
  return value;
}

function writeJSON(file: string, value: unknown) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(value, null, 2) + '\n', { flag: 'wx' });
}

async function copyBareProjects(dir: string, folder: string, name: string) {
  const rename = createEntryRenamer(name);
  for (const platform of ['android', 'ios']) {
    const source = path.join(folder, platform);
    fs.mkdirSync(path.join(dir, platform));
    for (const entry of fs.readdirSync(source, { recursive: true, withFileTypes: true })) {
      if (!entry.isFile()) continue;
      const file = path.join(entry.parentPath, entry.name);
      const relative = rename(path.relative(folder, file), TarTypeFlag.FILE);
      const dest = path.join(dir, relative);
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      fs.copyFileSync(file, dest, fs.constants.COPYFILE_EXCL);
    }
  }
  const files = await getTemplateFilesToRenameAsync({
    cwd: dir,
    renameConfig: defaultRenameConfig.filter((pattern) => /^(android|ios)\//.test(pattern)),
  });
  await renameTemplateAppNameAsync({ cwd: dir, name, files });
  fs.chmodSync(path.join(dir, 'android/gradlew'), 0o755);
}

async function materialize(
  dir: string,
  folder: string,
  manifest: string,
  alias: string,
  dev: boolean,
  sdk: ReturnType<typeof resolveSdk>,
  bundleName: string,
  slug: string
) {
  const info = JSON.parse(fs.readFileSync(path.join(folder, manifest), 'utf8'));
  if (
    info.name !== sdk.scope + '/' + alias ||
    info.harmony?.alias !== alias ||
    !/^57\.\d+\.\d+-oh\.[1-9]\d*$/.test(info.version)
  )
    throw new Error('Invalid SDK 57 template ' + alias);
  const pkg = applicationPackage(dir, slug, info, sdk, dev);
  const { expo } = JSON.parse(fs.readFileSync(path.join(folder, 'app.json'), 'utf8'));
  if (!['android', 'ios', 'harmony'].every((platform) => expo.platforms?.includes(platform))) {
    throw new Error('Expected an SDK 57 template for Android, iOS and HarmonyOS');
  }
  expo.name = path.basename(dir);
  expo.slug = slug;
  expo.scheme = slug.replace(/[^a-z0-9]/g, '').replace(/^([0-9])/, 'app$1');
  expo.harmony.bundleName = bundleName;
  const bare = alias === 'expo-template-bare-minimum';
  const appId = 'com.example.' + expo.scheme;
  expo.android.package = bare ? 'com.' + expo.scheme : appId;
  expo.ios.bundleIdentifier = bare ? 'org.name.' + expo.scheme : appId;
  const ignore = path.join(dir, '.gitignore');
  const stat = fs.lstatSync(ignore, { throwIfNoEntry: false });
  if (stat && (!stat.isFile() || stat.nlink > 1))
    throw new Error('Expected a regular .gitignore file.');
  for (const file of fs.readdirSync(folder)) {
    if (['gitignore', 'app.json', manifest, 'LICENSE', 'android', 'ios', 'harmony'].includes(file))
      continue;
    fs.cpSync(path.join(folder, file), path.join(dir, file), {
      recursive: true,
      force: false,
      errorOnExist: true,
    });
  }
  if (bare) await copyBareProjects(dir, folder, expo.scheme);
  writeJSON(path.join(dir, 'package.json'), pkg);
  writeJSON(path.join(dir, 'app.json'), { expo });
  fs.appendFileSync(ignore, '\n' + fs.readFileSync(path.join(folder, 'gitignore'), 'utf8'));
  fs.writeFileSync(path.join(dir, '.npmrc'), 'auto-install-peers=false\nignore-workspace=true\n', {
    flag: 'wx',
  });
  if (bare) prepareHostSkeleton(path.join(dir, 'harmony'), expo);
}

// Use the same extraction, native renaming and app metadata as create-expo.
// Only the SDK entry, Harmony command and application ID vary by default.
async function createFromUpstream(
  dir: string,
  template: string,
  sdk: ReturnType<typeof resolveSdk>,
  bundleName: string,
  dev: boolean
) {
  const name = path.basename(dir);
  const battery = template === 'battery';
  const bare = template === 'bare-minimum';
  const archive = path.join(assets, 'apps', (battery ? 'blank' : template) + '.tgz');
  const ignore = path.join(dir, '.gitignore');
  const stat = fs.lstatSync(ignore, { throwIfNoEntry: false });
  if (stat && (!stat.isFile() || stat.nlink !== 1))
    throw new Error('Expected a regular .gitignore file.');
  const existing = stat ? fs.readFileSync(ignore, 'utf8') : '';
  await extractLocalNpmTarballAsync(archive, dir, { expName: name });
  const files = await getTemplateFilesToRenameAsync({ cwd: dir });
  await renameTemplateAppNameAsync({ cwd: dir, files, name });
  await sanitizeTemplateAsync(dir);
  const pkgFile = path.join(dir, 'package.json'),
    appFile = path.join(dir, 'app.json');
  const pkg = JSON.parse(fs.readFileSync(pkgFile, 'utf8'));
  const config = JSON.parse(fs.readFileSync(appFile, 'utf8'));
  const optional = JSON.parse(fs.readFileSync(path.join(assets, 'optional.json'), 'utf8'));
  pkg.dependencies.expo = sdk.aliases.expo;
  pkg.scripts.harmony = 'expo run:harmony' + (dev ? ' --dev-client' : '');
  if (dev) pkg.dependencies['expo-dev-client'] = optional['expo-dev-client'];
  if (battery) {
    pkg.dependencies['expo-battery'] = optional['expo-battery'];
    fs.copyFileSync(path.join(assets, 'battery.js'), path.join(dir, 'index.js'));
  }
  config.expo.harmony = { ...config.expo.harmony, bundleName };
  if (config.expo.platforms && !config.expo.platforms.includes('harmony'))
    config.expo.platforms.push('harmony');
  fs.writeFileSync(pkgFile, JSON.stringify(pkg, null, 2) + '\n');
  fs.writeFileSync(appFile, JSON.stringify(config, null, 2) + '\n');
  const patterns = [
    existing,
    fs.readFileSync(ignore, 'utf8'),
    bare ? '' : '/harmony',
    fs.readFileSync(path.join(assets, 'gitignore'), 'utf8'),
  ];
  fs.writeFileSync(ignore, patterns.filter(Boolean).join('\n'));
  if (bare) {
    fs.chmodSync(path.join(dir, 'android/gradlew'), 0o755);
    prepareHostSkeleton(path.join(dir, 'harmony'), config.expo);
  }
}

export async function createHarmonyAsync(argv: string[]) {
  const t = argv.findIndex((a) => a === '-t' || a === '--template');
  if (t !== -1 && (!argv[t + 1] || argv[t + 1]?.startsWith('-'))) {
    argv = argv.slice();
    argv.splice(t + 1, 0, await promptTemplateAsync(true));
  }
  const args = arg(spec, { argv });
  if (args._.length > 1) throw new Error('Expected one project directory');
  const sdk = resolveSdk(args['--sdk-dir'] ?? process.env.EXPO_HARMONY_SDK_DIR);
  const template = normalizeTemplate(args['--template'] ?? 'default', sdk.scope);
  if (!templates.includes(template))
    throw new Error(
      'Unknown Harmony template ' +
        template +
        '. Choose ' +
        templates.join(', ') +
        '. Use --upstream for an external Expo template.'
    );
  const dev = !!args['--dev-client'];

  const input = args._[0] ?? '';
  const requested = args['--bundle-name'];
  if (requested !== undefined) validateBundle(requested);
  const dir = fs.realpathSync(await resolveProjectRootArgAsync(input, { yes: !!args['--yes'] }));
  const name = path.basename(dir);
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9_.-]/g, '')
    .replace(/^[._-]+/, '');
  if (!slug) throw new Error('Choose a project name containing letters or numbers');
  if (!/[a-z0-9]/.test(slug))
    throw new Error('Use at least one letter or number in the project name');
  const bundleName = validateBundle(
    requested ?? 'com.example.' + slug.replace(/[^a-z0-9]/g, '').slice(0, 100)
  );
  const alias = template === 'battery' ? 'expo-example-battery' : 'expo-template-' + template;
  const archive = sdk.templates[alias];
  if (!sdk.root) {
    await createFromUpstream(dir, template, sdk, bundleName, dev);
  } else if (archive) {
    const scratch = fs.mkdtempSync(path.join(os.tmpdir(), 'expo-template-'));
    try {
      await extractAsync(archive, scratch, {
        strip: 1,
        filter: (name, type) => name.startsWith('package' + path.sep) && type === TarTypeFlag.FILE,
      });
      await materialize(dir, scratch, 'package.json', alias, dev, sdk, bundleName, slug);
    } finally {
      fs.rmSync(scratch, { recursive: true, force: true });
    }
  } else {
    throw new Error('Local SDK does not contain template ' + alias);
  }
  if (!args['--no-agents-md']) await generateAgentFiles(dir);
  // Bare offline extraction must not probe the machine for package managers.
  const manager = sdk.root
    ? 'pnpm'
    : args['--no-install'] && !process.env.npm_config_user_agent
      ? 'npm'
      : resolvePackageManager();
  if (!args['--no-install']) {
    if (sdk.root) installLegacy(dir, dev, template === 'bare-minimum');
    else {
      await configurePackageManager(dir, manager);
      await installDependenciesAsync(dir, manager);
      if (template === 'bare-minimum') {
        run(dir, process.execPath, [
          path.join(dir, 'node_modules/expo/bin/cli'),
          'build:harmony',
          '--prepare-only',
          ...(dev ? ['--dev-client'] : []),
        ]);
      }
    }
  }
  if (!args['--no-git']) await initGitRepoAsync(dir);
  console.log('Created Expo SDK 57 project for Android, iOS and HarmonyOS', dir);
  if (args['--no-install']) console.log('Install dependencies with ' + manager + ' install.');
  console.log('Run HarmonyOS with ' + manager + ' run harmony.');
  console.log('Bundle name', bundleName);
}
