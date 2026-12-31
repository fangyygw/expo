#!/usr/bin/env node
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync, spawnSync } = require('node:child_process');

function hasHarmonyProjectMarkers(project, pkg) {
  const deps = pkg.dependencies || {};
  if (deps['@react-native-oh/react-native-harmony']) return true;
  if (typeof deps.expo === 'string' && deps.expo.includes('@expo-rnoh/expo')) return true;
  try {
    const appJson = JSON.parse(fs.readFileSync(path.resolve(project, 'app.json'), 'utf8'));
    if (appJson?.expo?.harmony) return true;
  } catch {}
  return fs.existsSync(path.resolve(project, 'harmony'));
}

function detectPackageManager(projectDir) {
  if (fs.existsSync(path.join(projectDir, 'pnpm-lock.yaml'))) return 'pnpm';
  if (fs.existsSync(path.join(projectDir, 'yarn.lock'))) return 'yarn';
  if (fs.existsSync(path.join(projectDir, 'package-lock.json'))) return 'npm';
  if (
    fs.existsSync(path.join(projectDir, 'bun.lock')) ||
    fs.existsSync(path.join(projectDir, 'bun.lockb'))
  )
    return 'bun';
  const ua = process.env.npm_config_user_agent || '';
  if (ua.startsWith('pnpm')) return 'pnpm';
  if (ua.startsWith('yarn')) return 'yarn';
  if (ua.startsWith('npm')) return 'npm';
  if (ua.startsWith('bun')) return 'bun';
  return 'pnpm';
}

function supportsIgnoreScripts(manager) {
  if (manager !== 'yarn') return true;
  try {
    const out = execFileSync(manager, ['--version'], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
      shell: process.platform === 'win32',
    }).trim();
    return Number(out.split('.')[0]) < 2;
  } catch {
    return false;
  }
}

function configure(project, sdk) {
  const file = path.resolve(project, 'package.json');
  const pkg = JSON.parse(fs.readFileSync(file, 'utf8'));
  const deps = pkg.dependencies;
  if (!deps?.['react-native'] || !hasHarmonyProjectMarkers(project, pkg))
    throw new Error(
      'Expected an RNOH project with react-native and @react-native-oh/react-native-harmony'
    );
  const release = sdk ? path.resolve(sdk) : null;
  const aliases = release
    ? require(path.join(release, 'manifest.json'))
    : require(
        fs.existsSync(path.join(__dirname, 'sdk-aliases.json'))
          ? './sdk-aliases.json'
          : path.resolve(__dirname, '../../../.expo/harmony-release/aliases.json')
      );
  const spec = (key) => {
    if (!aliases[key]) throw new Error('Missing SDK package ' + key);
    if (!release) return aliases[key];
    const entry = aliases[key],
      archive = path.resolve(release, entry.file);
    if (
      !archive.startsWith(release + path.sep) ||
      require('node:crypto').createHash('sha256').update(fs.readFileSync(archive)).digest('hex') !==
        entry.sha256
    )
      throw new Error('Invalid SDK archive ' + key);
    return 'file:' + path.relative(path.dirname(file), archive).split(path.sep).join('/');
  };
  pkg.pnpm ??= {};
  pkg.pnpm.overrides ??= {};
  pkg.scripts ??= {};
  // Migrate only entries emitted by older Harmony templates. Leave unrelated
  // packages and hand-written build commands in the host application alone.
  if (aliases['@expo/cli'] && !aliases['harmony-tools']) {
    for (const section of [deps, pkg.devDependencies, pkg.pnpm.overrides]) {
      if (!section) continue;
      const builder = section['harmony-tools'];
      if (
        /^npm:@expo-rnoh\/harmony-tools@|^file:.*expo-rnoh-harmony-tools-[^/]+\.tgz$/.test(builder)
      ) {
        delete section['harmony-tools'];
      }
    }
    const build = pkg.scripts['build:harmony'];
    if (build === 'expo-rnoh build' || build === 'expo-rnoh build --dev-client') {
      pkg.scripts['build:harmony'] = build.replace('expo-rnoh build', 'expo build:harmony');
    }
  }
  for (const key of Object.keys(aliases)) {
    const value = spec(key);
    if (
      key in deps ||
      [
        'expo',
        'expo-modules-core',
        'expo-constants',
        '@expo/dom-webview',
        'expo-font',
        'expo-server',
        '@expo/cli',
        '@expo/config',
        '@expo/metro-config',
        'expo-modules-autolinking',
        'babel-preset-expo',
      ].includes(key)
    )
      deps[key] = value;
    if (release || value.startsWith('npm:')) {
      pkg.pnpm.overrides[key] = value;
    } else if (
      typeof pkg.pnpm.overrides[key] === 'string' &&
      /^npm:@expo-rnoh\/|^file:.*expo-rnoh-[^/]+\.tgz$/.test(pkg.pnpm.overrides[key])
    ) {
      delete pkg.pnpm.overrides[key];
    }
  }
  pkg.scripts['prebuild:harmony'] ??= 'expo prebuild --platform harmony';
  pkg.scripts['build:harmony'] ??= 'expo build:harmony';
  pkg.scripts.harmony ??= 'expo run:harmony';
  return pkg;
}

function parseCliArgs(args) {
  let help = false;
  let version = false;
  let dryRun = false;
  let noInstall = false;
  let sdkDir;
  let projectDir;
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--harmony') continue;
    if (arg === '--help' || arg === '-h') {
      help = true;
      continue;
    }
    if (arg === '--version' || arg === '-v' || arg === '-V') {
      version = true;
      continue;
    }
    if (arg === '--dry-run') {
      dryRun = true;
      continue;
    }
    if (arg === '--no-install') {
      noInstall = true;
      continue;
    }
    if (arg === '--sdk-dir') {
      const next = args[i + 1];
      if (!next || next.startsWith('-')) throw new Error('Expected --sdk-dir <directory>');
      sdkDir = next;
      i++;
      continue;
    }
    if (arg.startsWith('--sdk-dir=')) {
      const value = arg.slice('--sdk-dir='.length);
      if (!value) throw new Error('Expected --sdk-dir <directory>');
      sdkDir = value;
      continue;
    }
    if (arg.startsWith('-')) {
      throw new Error('Unknown option: ' + arg);
    }
    if (projectDir) {
      throw new Error('Unexpected positional argument: ' + arg);
    }
    projectDir = arg;
  }
  return { help, version, dryRun, noInstall, sdkDir, projectDir };
}

function main(args) {
  const opts = parseCliArgs(args);
  if (opts.version) {
    const manifest = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../package.json'), 'utf8'));
    return console.log(manifest.version);
  }
  if (opts.help)
    return console.log(
      'Usage: install-expo-modules [project] --harmony [--sdk-dir <directory>] [--dry-run] [--no-install] [--version] [--help]'
    );
  const projectDir = path.resolve(opts.projectDir || process.cwd());
  const pkgPath = path.join(projectDir, 'package.json');
  const pkg = configure(projectDir, opts.sdkDir ?? process.env.EXPO_HARMONY_SDK_DIR);
  if (opts.dryRun) return console.log(JSON.stringify(pkg, null, 2));
  if (fs.lstatSync(pkgPath).isSymbolicLink())
    throw new Error('Refusing to replace a linked manifest');
  const data = JSON.stringify(pkg, null, 2) + '\n';
  if (data !== fs.readFileSync(pkgPath, 'utf8')) {
    const backup = path.join(projectDir, 'package.json.before-expo-harmony');
    if (!fs.existsSync(backup))
      fs.copyFileSync(pkgPath, backup, fs.constants.COPYFILE_EXCL);
    fs.writeFileSync(pkgPath, data);
  }
  if (
    !fs.readdirSync(projectDir).some((file) => /^metro[.]config[.](?:[cm]?js|ts)$/.test(file)) &&
    !pkg.metro
  ) {
    const template = path.join(__dirname, 'metro.config.js');
    fs.copyFileSync(
      fs.existsSync(template)
        ? template
        : path.resolve(__dirname, '../../../template-files/harmony-app/metro.config.js'),
      path.join(projectDir, 'metro.config.js'),
      fs.constants.COPYFILE_EXCL
    );
  }
  if (!opts.noInstall) {
    const manager = detectPackageManager(projectDir);
    const installArgs = ['install', ...(supportsIgnoreScripts(manager) ? ['--ignore-scripts'] : [])];
    const res = spawnSync(manager, installArgs, {
      cwd: projectDir,
      stdio: 'inherit',
      shell: process.platform === 'win32',
    });
    if (res.error) throw res.error;
    if (res.status !== 0) {
      throw new Error(`${manager} install exited with status ${res.status}`);
    }
  }
  console.log(
    'Configured Expo for RNOH. Set expo.harmony.bundleName in app.json before running expo build:harmony --prepare-only.'
  );
}
module.exports = { main, configure };
if (require.main === module) {
  try {
    main(process.argv.slice(2));
  } catch (error) {
    console.error(error?.message || String(error));
    process.exitCode = 1;
  }
}
