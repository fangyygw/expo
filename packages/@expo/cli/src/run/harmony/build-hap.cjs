// Prepare or compile an ARM64 host. Signing is opt-in. Does not install a HAP or publish.
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { execToolSync, withDevEcoSdkEnv } = require('./spawn.cjs');
const { scopeOf } = require('./sdk-names.cjs');
const { compatibleRevision } = require('./revisions.cjs');
const { metroPort } = require('./metro.cjs');
const { inlineProfile, withProjectSigning, findSigning, instructions } = require('./signing.cjs');
const { inspectOutput, marker, prepareHostSkeleton, expoSchemes } = require('./host-template.cjs');

function hostDirectory(app) {
  const project = path.join(app, 'harmony');
  const managed = path.join(project, marker);
  const existing = inspectOutput(project);
  if (!existing) {
    // Match upstream Android/iOS CNG: generate directly in <app>/harmony when absent.
    return project;
  }
  if (existing.isDirectory()) {
    if (fs.readdirSync(project).length === 0) {
      return project;
    }
    if (inspectOutput(managed)) {
      if (fs.readFileSync(managed, 'utf8').replace('\r\n', '\n') !== 'create-expo\n') {
        throw new Error('Unrecognized Harmony project marker: ' + managed);
      }
      return project;
    }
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
  if (needsCopy(src, dest)) {
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(src, dest);
  }
}

// OHPM and Hvigor write into each module root. Keep their outputs in the app's
// cache for CLI builds. ArkTS resolves symlinks back to the original directory,
// so it needs real source files alongside the generated oh_modules directory.
function syncLocalModule(app, name, root) {
  const cache = path.join(app, '.expo');
  const parent = path.join(cache, 'harmony-local');
  const target = path.join(parent, name);
  if (target === root || target.startsWith(root + path.sep) || root.startsWith(target + path.sep))
    throw new Error('Module source overlaps its build cache: ' + root);
  for (const dir of [cache, parent, target]) {
    if (!inspectOutput(dir)) fs.mkdirSync(dir);
  }
  const stamp = path.join(target, marker);
  const owner = 'expo-local-module\n';
  if (inspectOutput(stamp)) {
    if (fs.readFileSync(stamp, 'utf8') !== owner)
      throw new Error('Unexpected module cache: ' + target);
  } else {
    if (fs.readdirSync(target).length) throw new Error('Unmanaged module cache: ' + target);
    fs.writeFileSync(stamp, owner);
  }
  const outputs = new Set([
    marker,
    'build',
    'oh_modules',
    'oh-package-lock.json5',
    'BuildProfile.ets',
    '.hvigor',
    '.cxx',
    'node_modules',
    '.git',
    '.idea',
    '.deps',
    'library.har',
  ]);
  for (const file of outputs) inspectOutput(path.join(target, file));
  function sync(src, dest) {
    const keep = (file) => dest === target && outputs.has(file);
    const inputs = new Set(fs.readdirSync(src).filter((file) => !keep(file)));
    for (const file of fs.readdirSync(dest)) {
      if (keep(file) || inputs.has(file)) continue;
      fs.rmSync(path.join(dest, file), { recursive: true, force: true });
    }
    for (const file of inputs) {
      const from = path.join(src, file);
      const to = path.join(dest, file);
      const stat = fs.lstatSync(from);
      if (!stat.isFile() && !stat.isDirectory()) throw new Error('Invalid module input: ' + from);
      const current = inspectOutput(to);
      if (current && current.isDirectory() !== stat.isDirectory())
        fs.rmSync(to, { recursive: true });
      if (stat.isDirectory()) {
        fs.mkdirSync(to, { recursive: true });
        sync(from, to);
      } else {
        copyChanged(from, to);
      }
    }
  }
  sync(root, target);
  return target;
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
    {
      cwd: app,
      stdio: 'inherit',
      env: { ...process.env, EXPO_HARMONY_PLUGIN_ROOT: fs.realpathSync(app) },
    }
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
  const port = metroPort(args);
  const variants = args.filter((arg) => arg.startsWith('--variant='));
  const variant = variants[0]?.slice('--variant='.length) ?? 'debug';
  if (variants.length > 1 || !['debug', 'debugOptimized', 'release'].includes(variant)) {
    throw new Error('Expected a single debug, debugOptimized or release variant.');
  }
  const abis = args.filter((arg) => arg.startsWith('--abi='));
  const abi = abis[0]?.slice('--abi='.length) ?? 'arm64-v8a';
  if (abis.length > 1 || !['arm64-v8a', 'x86_64'].includes(abi)) {
    throw new Error('Expected a single arm64-v8a or x86_64 ABI.');
  }
  const buildMode = variant === 'release' ? 'release' : 'debug';
  if (buildMode === 'release' && (port || args.includes('--dev-client'))) {
    throw new Error('Release builds cannot load Metro or the development launcher.');
  }
  if (port && ((!sign && !args.includes('--emulator')) || prepare))
    throw new Error('Metro is only supported for run:harmony.');
  const destination = override ? path.resolve(override) : hostDirectory(app);
  if (!override && destination === path.join(app, '.expo/harmony-host')) {
    console.warn(
      'Existing harmony/ is unmanaged. Building the separate generated project at ' + destination
    );
  }
  // A staged project must remain a sibling of harmony/ so relative HAR references survive promotion.
  if (override && path.dirname(destination) !== path.resolve(app)) {
    throw new Error('A staged Harmony host must be directly inside the application directory');
  }
  inspectOutput(destination);
  checkGeneratedFiles(destination);
  const project = inlineProfile(destination);
  const { exp } = require(tooling.packageDir(app, '@expo/config')).getConfig(app, {
    isPublicConfig: true,
    skipPlugins: true,
  });
  const signing =
    sign &&
    findSigning(app, destination, {
      release: buildMode === 'release',
      bundleName: exp.harmony?.bundleName || exp.android?.package,
      project,
    });
  if (sign && !signing) throw new Error('Missing HarmonyOS signing config. ' + instructions);
  return withProjectSigning(destination, project, () =>
    compileHost(app, args, {
      exec,
      tooling,
      applyMods,
      destination,
      override,
      prepare,
      signing,
      port,
      variant,
      abi,
      buildMode,
      exp,
    })
  );
}

function compileHost(
  app,
  args,
  {
    exec,
    tooling,
    applyMods,
    destination,
    override,
    prepare,
    signing,
    port,
    variant,
    abi,
    buildMode,
    exp,
  }
) {
  const { packageDir, resolve, linking } = tooling;
  const modules = resolve(app);
  const nativeNames = new Map(modules.map(mod=>[mod.packageName,mod.ohPackageName]));
  const nativeScope = scopeOf(nativeNames.get('expo-modules-core'));
  const nativeName = (key) => {
    const name=nativeNames.get(key);
    if(!scopeOf(name)) throw Error('Missing or invalid native package for '+key);
    return name;
  };
  const packages = new Map(
    modules.map((mod) => [
      mod.packageName,
      path.dirname(mod.sourceModule?.root ?? path.dirname(mod.harPath)),
    ])
  );
  const cpp = (name, file) => path.join(packages.get(name), 'harmony/library/src/main/cpp', file);
  const raw = path.join(destination, 'entry/src/main/resources/rawfile');
  const companions = require('./modules.cjs').companionIndex(app);
  // Respect local source overrides chosen by autolinking. A companion contains
  // only native files that differ from the installed official module.
  function pair(name) {
    const item = companions?.modules[name];
    return item && packages.get(name) === item.dir ? item : undefined;
  }
  const rnoh = companions
    ? packageDir(app, '@react-native-oh/react-native-harmony')
    : path.dirname(
        require.resolve('@react-native-oh/react-native-harmony/package.json', { paths: [app] })
      );
  const env = {
    ...withDevEcoSdkEnv(process.env),
    EXPO_METRO_TARGET: 'harmony',
    NODE_ENV: port ? 'development' : 'production',
  };
  const run = (cwd, command, params) => execToolSync(exec, command, params, { cwd, env, stdio: 'inherit' });
  const write = (file, data) =>
    fs.writeFileSync(path.join(destination, file), JSON.stringify(data, null, 2) + '\n');
  const config = require(packageDir(app, '@expo/config'));
  for (const name of ['expo', 'expo-modules-core'])
    if (!packages.has(name)) throw new Error('Missing ' + name);
  fs.accessSync(path.join(rnoh, 'react_native_openharmony.har'));
  prepareHostSkeleton(destination, exp, {
    app,
    cache: !override && destination === path.join(app, '.expo/harmony-host'),
    tasks: packages.has('expo-task-manager'),
    nativeNames,
  });
  const read = (file) => JSON.parse(fs.readFileSync(path.join(destination, file), 'utf8'));
  if (variant === 'debugOptimized' || abi !== 'arm64-v8a') {
    const entry = read('entry/build-profile.json5');
    const native = entry.buildOption.externalNativeOptions;
    if (abi !== 'arm64-v8a') {
      native.abiFilters = [abi];
    }
    if (variant === 'debugOptimized') {
      native.arguments += ' -DREACT_NATIVE_DEBUG_OPTIMIZED=ON';
      // Hvigor appends its debug flags after cppFlags. A directory compile
      // option comes after -O0 and applies to RNOH and the app's native code.
      const cmake = path.join(destination, 'entry/src/main/cpp/CMakeLists.txt');
      const contents = fs.readFileSync(cmake, 'utf8');
      const before = 'add_subdirectory("${RNOH}" rnoh)';
      if (!contents.includes(before)) throw new Error('Missing RNOH CMake project');
      fs.writeFileSync(cmake, contents.replace(before, 'add_compile_options(-O2)\n' + before));
    }
    write('entry/build-profile.json5', entry);
  }
  fs.mkdirSync(raw, { recursive: true });
  const cppDir = path.join(destination, 'entry/src/main/cpp');
  for (const [pkg, file] of [
    ['expo', 'PackageProvider.cpp'],
    ['expo-modules-core', 'ExpoPackage.h'],
    ['expo-modules-core', 'ExpoCppRegistry.h'],
    ['expo-modules-core', 'ExpoSurface.h'],
    ['expo-modules-core', 'ExpoJSIValue.h'],
    ['expo-modules-core', 'ExpoJSIValue.cpp'],
    ['expo-modules-core', 'ExpoModulesRuntime.h'],
    ['expo-modules-core', 'ExpoModulesRuntime.cpp'],
  ]) {
    copyChanged(cpp(pkg, file), path.join(cppDir, file));
  }
  const coreCommonFiles = [
    'EventEmitter.h',
    'EventEmitter.cpp',
    'NativeModule.h',
    'NativeModule.cpp',
    'SharedObject.h',
    'SharedObject.cpp',
    'SharedRef.h',
    'SharedRef.cpp',
    'LazyObject.h',
    'LazyObject.cpp',
    'JSI/JSIUtils.h',
    'JSI/JSIUtils.cpp',
    'JSI/TypedArray.h',
    'JSI/TypedArray.cpp',
    'JSI/MemoryBuffer.h',
    'JSI/MemoryBuffer.cpp',
    'JSI/ObjectDeallocator.h',
    'JSI/ObjectDeallocator.cpp',
    'fabric/ContentOriginRegistry.h',
    'fabric/ExpoViewProps.h',
    'fabric/ExpoViewProps.cpp',
    'fabric/ExpoViewState.h',
    'fabric/ExpoViewState.cpp',
    'fabric/ExpoViewEventEmitter.h',
    'fabric/ExpoViewEventEmitter.cpp',
    'fabric/ExpoViewShadowNode.h',
    'fabric/ExpoViewShadowNode.cpp',
    'fabric/ExpoViewComponentDescriptor.h',
  ];
  const coreCommonCandidates = [
    pair('expo-modules-core')?.source,
    packages.get('expo-modules-core'),
  ].filter(Boolean);
  let coreCommonRoot = coreCommonCandidates.find((dir) =>
    fs.existsSync(path.join(dir, 'common/cpp/EventEmitter.cpp'))
  );
  if (!coreCommonRoot) {
    try {
      const resolved = packageDir(app, 'expo-modules-core');
      if (resolved && fs.existsSync(path.join(resolved, 'common/cpp/EventEmitter.cpp'))) {
        coreCommonRoot = resolved;
      }
    } catch {}
  }
  if (!coreCommonRoot) {
    throw new Error('Missing upstream expo-modules-core common/cpp sources');
  }
  for (const rel of coreCommonFiles) {
    copyChanged(
      path.join(coreCommonRoot, 'common/cpp', rel),
      path.join(cppDir, 'expo_common', rel)
    );
  }
  if (packages.has('expo-sqlite')) {
    for (const file of ['ExpoSQLite.cpp', 'ExpoSQLite.h']) {
      copyChanged(cpp('expo-sqlite', file), path.join(cppDir, file));
    }
    for (const file of ['sqlite3.c', 'sqlite3.h']) {
      copyChanged(
        path.join(
          pair('expo-sqlite')?.source ?? packages.get('expo-sqlite'),
          'vendor/sqlite3',
          file
        ),
        path.join(cppDir, file)
      );
    }
  }
  if (packages.has('expo-gl')) {
    const gl = pair('expo-gl');
    const source = path.join(gl?.source ?? packages.get('expo-gl'), 'common');
    const output = path.join(cppDir, 'gl');
    if (gl?.cpp) {
      fs.mkdirSync(output, { recursive: true });
      const replaced = new Set(gl.cpp);
      for (const file of fs.readdirSync(source)) {
        const input = replaced.has(file)
          ? path.join(gl.dir, 'common', file)
          : path.join(source, file);
        if (fs.lstatSync(input).isFile()) copyChanged(input, path.join(output, file));
        replaced.delete(file);
      }
      if (replaced.size) throw Error('Missing Expo GL sources: ' + [...replaced].join(', '));
    } else {
      copyTree(source, output, { recursive: true });
    }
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
      `import { PrintRenderer } from '${nativeName('expo-print')}';\n` +
        fs
          .readFileSync(page, 'utf8')
          .replace('    }\n    .width', '      PrintRenderer()\n    }\n    .width')
    );
  }
  const dependency = '@rnoh/react-native-openharmony';
  const runtime = path.join(rnoh, 'react_native_openharmony.har');
  const extras = require('./rnoh-packages.cjs')(app, destination);
  const profileFile = 'build-profile.json5';
  const hostProfile = read(profileFile);
  const realHost = fs.realpathSync(destination);
  const moduleNames = new Set(hostProfile.modules.map((item) => item.name));
  const sourceLibraries = [];
  for (const mod of modules) {
    const project = fs.realpathSync(mod.sourceModule?.root ?? path.dirname(mod.harPath));
    const name =
      mod.sourceModule?.name ??
      JSON.parse(fs.readFileSync(path.join(project, 'build-profile.json5'), 'utf8')).modules[0]
        .name;
    if (!/^[a-z][a-z0-9_]*$/.test(name)) throw new Error('Invalid module name');
    // Autolinking resolves symlinks for local modules, linked libraries and the
    // parent of a standalone example. Let Hvigor compile these with the app.
    if (
      mod.sourceModule ||
      (!project.split(path.sep).includes('node_modules') &&
        (!nativeScope || scopeOf(mod.ohPackageName) !== nativeScope))
    ) {
      if (moduleNames.has(name)) throw new Error('Duplicate HarmonyOS project module: ' + name);
      moduleNames.add(name);
      // Explicit prebuild exposes the editable source directly to DevEco Studio.
      const source = mod.sourceModule ? project : path.join(project, 'library');
      const library = mod.sourceModule && !prepare ? syncLocalModule(app, name, source) : source;
      hostProfile.modules.push({
        name,
        srcPath: path.relative(realHost, library).split(path.sep).join('/'),
        targets: [{ name: 'default' }],
      });
      extras[mod.ohPackageName] = library;
      sourceLibraries.push(library);
      continue;
    }
    if (!fs.existsSync(mod.harPath)) throw new Error('Missing HAR for ' + mod.packageName);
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
  write(profileFile, hostProfile);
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
      Object.entries(extras).map(([name, file]) => [
        name,
        path.relative(fs.realpathSync(base), fs.realpathSync(file)).split(path.sep).join('/'),
      ])
    );
  const relPosix = (from, to) =>
    path.relative(fs.realpathSync(from), fs.realpathSync(to)).split(path.sep).join('/');
  write('oh-package.json5', {
    ...read('oh-package.json5'),
    overrides: {
      ...dependenciesAt(destination),
      [dependency]: relPosix(destination, runtime),
    },
  });
  write('entry/oh-package.json5', {
    ...read('entry/oh-package.json5'),
    dependencies: {
      [dependency]: relPosix(path.join(destination, 'entry'), runtime),
      ...dependenciesAt(path.join(destination, 'entry')),
    },
  });
  const manifest = read('entry/src/main/module.json5');
  const privateUpdates = config.getConfig(app, { skipPlugins: true }).exp.updates;
  const hasDevClient = [
    'expo-dev-launcher',
    'expo-dev-menu-interface',
    'expo-dev-client',
    '@expo/log-box',
  ].every((name) => packages.has(name));
  require('./host-options.cjs')({
    packages,
    nativeName,
    dev: args.includes('--dev-client') || Boolean(port && hasDevClient),
    buildMode,
    logBoxSource: pair('@expo/log-box')?.source,
    metroPort: port,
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
    const widgetsDir = packages.get('expo-widgets');
    if (!widgetsDir) {
      throw new Error(
        'harmony.widgets is configured in app.json, but expo-widgets is not installed. Run `npx expo install expo-widgets`.'
      );
    }
    for (const file of ['ExpoFormExtension.ets', 'ExpoCard.ets']) {
      copyChanged(
        path.join(widgetsDir, 'harmony/entry', file),
        path.join(destination, 'entry/src/main/ets', file)
      );
    }
    write('entry/src/main/resources/base/profile/expo_forms.json', { forms });
    const formAbility = {
      name: 'ExpoFormExtension',
      type: 'form',
      srcEntry: './ets/ExpoFormExtension.ets',
      exported: true,
      metadata: [{ name: 'ohos.extension.form', resource: '$profile:expo_forms' }],
    };
    const existingFormIndex = manifest.module.extensionAbilities.findIndex(
      (item) => item.name === 'ExpoFormExtension'
    );
    if (existingFormIndex >= 0) {
      manifest.module.extensionAbilities[existingFormIndex] = formAbility;
    } else {
      manifest.module.extensionAbilities.push(formAbility);
    }
  }
  write('entry/src/main/module.json5', manifest);
  for (const library of sourceLibraries) {
    const assets = path.join(library, 'src/main/resources/rawfile');
    if (fs.existsSync(assets)) copyTree(assets, raw, { recursive: true });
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
    !args.includes('--dev-client') &&
    !port
  ) {
    publicConfig.updates = {
      ...publicConfig.updates,
      codeSigningCertificate: 'expo-updates.pem',
      codeSigningMetadata: privateUpdates.codeSigningMetadata,
    };
  }
  if (exp.harmony?.appId || exp.harmony?.clientId) {
    const moduleMetadata = (manifest.module.metadata ??= []);
    for (const [name, value] of [
      ['app_id', exp.harmony.appId],
      ['client_id', exp.harmony.clientId],
    ]) {
      if (!value) continue;
      const existing = moduleMetadata.find((entry) => entry.name === name);
      if (existing) {
        existing.value = String(value);
      } else {
        moduleMetadata.push({ name, value: String(value) });
      }
    }
    manifest.module.metadata = moduleMetadata;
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
  if (!port || args.includes('--dev-client')) {
    run(app, process.execPath, [
      path.join(packageDir(app, '@expo/cli'), 'build/bin/cli'),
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
  }
  if (!args.includes('--no-install')) {
    run(destination, 'ohpm', ['install']);
    if (companions?.dependencies) require('./companion-cache.cjs').pruneLegacy(app);
  }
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
        env,
        variant
      )
    : undefined;
  if (cache && !args.includes('--reset-cache') && cache.restore()) {
    console.log('Restored unsigned HarmonyOS HAP from local cache');
    return destination;
  }
  try {
    if (signing) {
      profile.app.signingConfigs = [signing];
      profile.app.products[0].signingConfig = signing.name;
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
      'buildMode=' + buildMode,
      ...(args.includes('--no-build-cache') ? ['--no-incremental'] : []),
      '--no-daemon',
      'assembleHap',
    ]);
  } finally {
    if (signing) {
      fs.writeFileSync(path.join(destination, 'build-profile.json5'), originalProfile);
    }
  }
  if (cache && !cache.store()) console.warn('Unable to save HarmonyOS build cache');
  if (signing) fs.accessSync(signedHapPath(destination));
  return destination;
}

if (require.main === module) {
  try {
    const destination = buildHap(
      path.resolve(process.argv[2] || process.cwd()),
      process.argv.slice(3)
    );
    if (process.argv.includes('--prepare-only'))
      console.log('Prepared HarmonyOS project at ' + destination);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
module.exports = { buildHap, hostDirectory, signedHapPath };
