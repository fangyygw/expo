// Prepare or compile an ARM64 host. Signing is opt-in. Does not install a HAP or publish.
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { compatibleRevision } = require('./revisions.cjs');
const { inspectOutput, marker, prepareHostSkeleton, expoSchemes } = require('./host-template.cjs');

function hostDirectory(app) {
  const project = path.join(app, 'harmony');
  const managed = path.join(project, marker);
  if (inspectOutput(project)?.isDirectory() && inspectOutput(managed)) {
    if (fs.readFileSync(managed, 'utf8').replace('\r\n', '\n') !== 'create-expo\n') {
      throw new Error('Unrecognized Harmony project marker: ' + managed);
    }
    return project;
  }
  const cache = path.join(app, '.expo');
  inspectOutput(cache);
  const fallback = path.join(cache, 'harmony-host');
  if (inspectOutput(fallback)?.isDirectory() && fs.readdirSync(fallback).length) {
    // Existing SDK hosts predate the marker. Their generated manifest identifies them.
    const manifest = path.join(fallback, 'oh-package.json5');
    const owner = path.join(fallback, marker);
    const recognized = inspectOutput(owner) && fs.readFileSync(owner, 'utf8') === 'expo-rnoh\n';
    if (
      !recognized &&
      (!inspectOutput(manifest) ||
        JSON.parse(fs.readFileSync(manifest, 'utf8')).name !== 'expo-host')
    ) {
      throw new Error('Refusing to overwrite an unmanaged Harmony project: ' + fallback);
    }
  }
  return fallback;
}

function signedHapPath(host) {
  return path.join(host, 'entry/build/default/outputs/default/entry-default-signed.hap');
}

function checkGeneratedFiles(host) {
  function visit(file) {
    if (inspectOutput(file)?.isDirectory()) {
      for (const child of fs.readdirSync(file)) visit(path.join(file, child));
    }
  }
  // Check source trees without following package manager links in oh_modules.
  for (const file of [
    'entry',
    'oh_modules',
    'entry/oh_modules',
    '.hvigor',
    'entry/.cxx',
    'entry/build',
    'entry/build/default',
    'entry/build/default/outputs',
    'entry/build/default/outputs/default',
  ]) {
    inspectOutput(path.join(host, file));
  }
  inspectOutput(signedHapPath(host));
  for (const file of [
    'hvigor',
    'AppScope',
    'entry/src',
    'index.map',
    'hvigorfile.ts',
    'entry/hvigorfile.ts',
    'build-profile.json5',
    'entry/build-profile.json5',
    'oh-package.json5',
    'entry/oh-package.json5',
    'oh-package-lock.json5',
    'entry/oh-package-lock.json5',
  ]) {
    visit(path.join(host, file));
  }
}

function needsCopy(src, dest) {
  if (!fs.existsSync(dest) || fs.statSync(src).isDirectory()) return true;
  return !fs.readFileSync(src).equals(fs.readFileSync(dest));
}
function copyChanged(src, dest) {
  if (needsCopy(src, dest)) fs.copyFileSync(src, dest);
}
function copyTree(src, dest, options) {
  fs.cpSync(src, dest, {
    ...options,
    filter(source, target) {
      if (fs.lstatSync(source).isSymbolicLink())
        throw new Error('Cannot copy a linked host resource: ' + source);
      return needsCopy(source, target);
    },
  });
}
function applyHarmonyMods(app, destination, packageDir) {
  // Keep the synchronous build API while awaiting async Expo mods in an isolated process.
  execFileSync(
    process.execPath,
    [
      '-e',
      'require(process.argv[1]).compileHarmonyModsAsync(process.cwd(), process.argv[2]).catch(error => { console.error(error); process.exitCode = 1; })',
      packageDir(app, '@expo/prebuild-config'),
      destination,
    ],
    { cwd: app, stdio: 'inherit' }
  );
}

function buildHap(
  app,
  args,
  {
    exec = execFileSync,
    tooling = require('./modules.cjs'),
    destination: override,
    applyMods = applyHarmonyMods,
  } = {}
) {
  const prepare = args.includes('--prepare-only');
  const sign = args.includes('--sign');
  if (sign && args.includes('--build-cache'))
    throw new Error('Build cache is only available for unsigned HAPs.');
  if (prepare && sign) throw new Error('Preparing a project cannot use --sign.');
  if (!prepare && args.includes('--bundle')) throw new Error('--bundle requires --prepare-only.');
  const destination = override ? path.resolve(override) : hostDirectory(app);
  // A staged project must remain a sibling of harmony/ so relative HAR references survive promotion.
  if (override && path.dirname(destination) !== path.resolve(app)) {
    throw new Error('A staged Harmony host must be directly inside the application directory');
  }
  inspectOutput(destination);
  checkGeneratedFiles(destination);
  const { packageDir, resolve, linking } = tooling;
  const modules = resolve(app);
  const packages = new Map(
    modules.map((mod) => [mod.packageName, path.dirname(path.dirname(mod.harPath))])
  );
  const cpp = (name, file) => path.join(packages.get(name), 'harmony/library/src/main/cpp', file);
  const raw = path.join(destination, 'entry/src/main/resources/rawfile');
  const rnoh = path.dirname(
    require.resolve('@react-native-oh/react-native-harmony/package.json', { paths: [app] })
  );
  const env = {
    ...process.env,
    DEVECO_SDK_HOME: process.env.DEVECO_SDK_HOME || '/Applications/DevEco-Studio.app/Contents/sdk',
    EXPO_METRO_TARGET: 'harmony',
    NODE_ENV: 'production',
  };
  const run = (cwd, command, params) => exec(command, params, { cwd, env, stdio: 'inherit' });
  const write = (file, data) =>
    fs.writeFileSync(path.join(destination, file), JSON.stringify(data, null, 2) + '\n');
  const config = require(packageDir(app, '@expo/config'));
  const { exp } = config.getConfig(app, { isPublicConfig: true, skipPlugins: true });
  for (const mod of modules)
    if (!fs.existsSync(mod.harPath)) throw new Error('Missing HAR for ' + mod.packageName);
  for (const name of ['expo', 'expo-modules-core'])
    if (!packages.has(name)) throw new Error('Missing ' + name);
  fs.accessSync(path.join(rnoh, 'react_native_openharmony.har'));
  prepareHostSkeleton(destination, exp, {
    app,
    cache: !override && destination === path.join(app, '.expo/harmony-host'),
    tasks: packages.has('expo-task-manager'),
  });
  const read = (file) => JSON.parse(fs.readFileSync(path.join(destination, file), 'utf8'));
  fs.mkdirSync(raw, { recursive: true });
  for (const [pkg, file] of [
    ['expo', 'PackageProvider.cpp'],
    ['expo-modules-core', 'ExpoPackage.h'],
    ['expo-modules-core', 'ExpoSurface.h'],
  ]) {
    copyChanged(cpp(pkg, file), path.join(destination, 'entry/src/main/cpp', file));
  }
  const cppDir = path.join(destination, 'entry/src/main/cpp');
  if (packages.has('expo-sqlite')) {
    for (const file of ['ExpoSQLite.cpp', 'ExpoSQLite.h']) {
      copyChanged(cpp('expo-sqlite', file), path.join(cppDir, file));
    }
    for (const file of ['sqlite3.c', 'sqlite3.h']) {
      copyChanged(
        path.join(packages.get('expo-sqlite'), 'vendor/sqlite3', file),
        path.join(cppDir, file)
      );
    }
  }
  if (packages.has('expo-gl')) {
    copyTree(path.join(packages.get('expo-gl'), 'common'), path.join(cppDir, 'gl'), {
      recursive: true,
    });
    for (const file of ['ExpoGL.cpp', 'ExpoGL.h']) {
      copyChanged(cpp('expo-gl', file), path.join(cppDir, file));
    }
  }
  const ets = path.join(destination, 'entry/src/main/ets');
  linking(app, 'generate-modules-provider', '--target', path.join(ets, 'ExpoModulesProvider.ets'));
  const watchedDirectories = exp.experiments?.inlineModules?.watchedDirectories;
  if (watchedDirectories?.length) {
    require(packageDir(app, '@expo/inline-modules')).updateHarmonyProject({
      projectRoot: app,
      etsRoot: ets,
      watchedDirectories,
    });
  }
  if (packages.has('expo-print')) {
    const page = path.join(ets, 'pages/Index.ets');
    fs.writeFileSync(
      page,
      "import { PrintRenderer } from '@expo-rnoh/expo-print';\n" +
        fs
          .readFileSync(page, 'utf8')
          .replace('    }\n    .width', '      PrintRenderer()\n    }\n    .width')
    );
  }
  const dependency = '@rnoh/react-native-openharmony';
  const runtime = path.join(rnoh, 'react_native_openharmony.har');
  const extras = require('./rnoh-packages.cjs')(app, destination);
  for (const mod of modules) {
    const name = JSON.parse(
      fs.readFileSync(path.join(path.dirname(mod.harPath), 'build-profile.json5'), 'utf8')
    ).modules[0].name;
    if (!/^[a-z][a-z0-9_]+$/.test(name)) throw new Error('Invalid module name');
    const rebuilt = path.join(app, '.expo/harmony-modules', name, 'library.har');
    if (fs.existsSync(rebuilt)) {
      const meta = JSON.parse(
        exec('tar', ['xOf', rebuilt, 'package/oh-package.json5'], { encoding: 'utf8' })
      );
      // A previous local rebuild is cached outside node_modules. Never load
      // its old native implementation with a newly installed JS revision.
      if (
        meta.name === mod.ohPackageName &&
        meta.version !== mod.ohPackageVersion &&
        compatibleRevision(mod.ohPackageVersion, meta.version)
      ) {
        console.warn(
          'Ignoring older local HAR for ' + mod.packageName + '. Using the installed revision.'
        );
        extras[mod.ohPackageName] = mod.harPath;
        continue;
      }
      if (meta.name !== mod.ohPackageName || meta.version !== mod.ohPackageVersion)
        throw new Error('Stale rebuilt HAR. Rebuild ' + mod.packageName);
      extras[mod.ohPackageName] = rebuilt;
    } else extras[mod.ohPackageName] = mod.harPath;
  }
  fs.appendFileSync(
    path.join(cppDir, 'Extras.cmake'),
    ['SQLITE', 'GL']
      .map(
        (key) =>
          'set(EXPO_WITH_' +
          key +
          ' ' +
          (packages.has('expo-' + key.toLowerCase()) ? 'ON' : 'OFF') +
          ')\n'
      )
      .join('')
  );
  const dependenciesAt = (base) =>
    Object.fromEntries(
      Object.entries(extras).map(([name, file]) => [name, path.relative(base, file)])
    );
  write('oh-package.json5', {
    ...read('oh-package.json5'),
    overrides: {
      ...dependenciesAt(destination),
      [dependency]: path.relative(destination, runtime),
    },
  });
  write('entry/oh-package.json5', {
    ...read('entry/oh-package.json5'),
    dependencies: {
      [dependency]: path.relative(path.join(destination, 'entry'), runtime),
      ...dependenciesAt(path.join(destination, 'entry')),
    },
  });
  const manifest = read('entry/src/main/module.json5');
  const privateUpdates = config.getConfig(app, { skipPlugins: true }).exp.updates;
  require('./host-options.cjs')({
    packages,
    dev: args.includes('--dev-client'),
    ets,
    manifest,
    exp,
    app,
    raw,
    updates: privateUpdates,
  });
  const widgets = exp.harmony?.widgets || [];
  if (widgets.length) {
    const forms = widgets.map((name, index) => {
      if (!/^[a-zA-Z0-9_.-]+$/.test(name)) throw new Error('Invalid widget name');
      return {
        name,
        displayName: '$string:app_name',
        description: '$string:app_name',
        src: './ets/ExpoCard.ets',
        uiSyntax: 'arkts',
        window: { designWidth: 720, autoDesignWidth: true },
        colorMode: 'auto',
        isDynamic: true,
        isDefault: index === 0,
        updateEnabled: true,
        updateDuration: 1,
        defaultDimension: '2*4',
        supportDimensions: ['2*2', '2*4', '4*4'],
      };
    });
    for (const file of ['ExpoFormExtension.ets', 'ExpoCard.ets']) {
      copyChanged(
        path.join(packages.get('expo-widgets'), 'harmony/entry', file),
        path.join(destination, 'entry/src/main/ets', file)
      );
    }
    write('entry/src/main/resources/base/profile/expo_forms.json', { forms });
    manifest.module.extensionAbilities.push({
      name: 'ExpoFormExtension',
      type: 'form',
      srcEntry: './ets/ExpoFormExtension.ets',
      exported: true,
      metadata: [{ name: 'ohos.extension.form', resource: '$profile:expo_forms' }],
    });
  }
  write('entry/src/main/module.json5', manifest);
  const modulesDir = path.join(app, 'modules');
  if (fs.existsSync(modulesDir)) {
    for (const module of fs.readdirSync(modulesDir)) {
      const assets = path.join(modulesDir, module, 'harmony/library/src/main/resources/rawfile');
      if (fs.existsSync(assets)) copyTree(assets, raw, { recursive: true });
    }
  }
  const { harmony, ...publicConfig } = exp;
  // Make exactly the scheme(s) registered on this platform visible to Expo Linking.
  // Do not expose the other Harmony-specific fields or signing configuration.
  if (harmony?.scheme != null || exp.scheme != null) {
    const schemes = expoSchemes(exp);
    publicConfig.scheme = schemes.length === 1 ? schemes[0] : schemes;
  }
  if (
    packages.has('expo-updates') &&
    privateUpdates?.codeSigningCertificate &&
    !args.includes('--dev-client')
  ) {
    publicConfig.updates = {
      ...publicConfig.updates,
      codeSigningCertificate: 'expo-updates.pem',
      codeSigningMetadata: privateUpdates.codeSigningMetadata,
    };
  }
  if (exp.harmony?.pushKitEnabled) {
    const abilityMetadata = (manifest.module.metadata ??= []);
    for (const [name, value] of [
      ['app_id', exp.harmony.appId],
      ['client_id', exp.harmony.clientId],
    ]) {
      if (value) abilityMetadata.push({ name, value: String(value) });
    }
    manifest.module.metadata = abilityMetadata;
    write('entry/src/main/module.json5', manifest);
  }
  if (process.env.EXPO_HARMONY_RUN_ID) {
    publicConfig.extra = {
      ...publicConfig.extra,
      harmonyVerificationId: process.env.EXPO_HARMONY_RUN_ID,
    };
  }
  write('entry/src/main/resources/rawfile/app.config', publicConfig);
  applyMods(app, destination, packageDir);
  if (prepare && !args.includes('--bundle')) return destination;
  const cli = path.join(packageDir(app, '@expo/cli'), 'build/bin/cli');
  run(app, process.execPath, [
    cli,
    'export:embed',
    '--platform',
    'harmony',
    ...(args.includes('--reset-cache') ? ['--reset-cache'] : []),
    '--dev',
    'false',
    '--bundle-output',
    path.join(raw, 'index.js'),
    '--sourcemap-output',
    path.join(destination, 'index.map'),
    '--assets-dest',
    raw,
    '--max-workers',
    '3',
  ]);
  run(destination, 'ohpm', ['install']);
  if (prepare) return destination;
  // Read after plugin evaluation so signing does not replace custom SDK settings.
  const profile = read('build-profile.json5');
  const originalProfile = fs.readFileSync(path.join(destination, 'build-profile.json5'));
  const cache = args.includes('--build-cache')
    ? require('./hap-cache.cjs').cacheFor(
        app,
        destination,
        { ...extras, [dependency]: runtime },
        packageDir(app, '@expo/local-build-cache-provider'),
        env
      )
    : undefined;
  if (cache && !args.includes('--reset-cache') && cache.restore()) {
    console.log('Restored unsigned HarmonyOS HAP from local cache');
    return destination;
  }
  try {
    if (sign) {
      const json5 = require(require.resolve('json5', { paths: [app, __dirname] }));
      const file = path.resolve(
        app,
        process.env.EXPO_HARMONY_SIGNING_CONFIG_FILE || 'signing/signing-config.json5'
      );
      const {
        app: { signingConfigs },
      } = json5.parse(fs.readFileSync(file, 'utf8'));
      const selected = signingConfigs.find((item) => item.name === 'default') ?? signingConfigs[0];
      for (const key of ['storeFile', 'certpath', 'profile']) {
        selected.material[key] = path.resolve(path.dirname(file), selected.material[key]);
        fs.accessSync(selected.material[key]);
      }
      profile.app.signingConfigs = [selected];
      profile.app.products[0].signingConfig = selected.name;
      fs.chmodSync(path.join(destination, 'build-profile.json5'), 0o600);
      write('build-profile.json5', profile);
    }
    run(destination, 'hvigorw', [
      '--mode',
      'module',
      '-p',
      'module=entry@default',
      '-p',
      'product=default',
      '-p',
      'buildMode=debug',
      '--no-daemon',
      'assembleHap',
    ]);
  } finally {
    if (sign) {
      fs.writeFileSync(path.join(destination, 'build-profile.json5'), originalProfile);
    }
  }
  if (cache && !cache.store()) console.warn('Unable to save HarmonyOS build cache');
  if (sign) fs.accessSync(signedHapPath(destination));
  return destination;
}

if (require.main === module) {
  const destination = buildHap(
    path.resolve(process.argv[2] || process.cwd()),
    process.argv.slice(3)
  );
  if (process.argv.includes('--prepare-only'))
    console.log('Prepared HarmonyOS project at ' + destination);
}
module.exports = { buildHap, hostDirectory, signedHapPath };
