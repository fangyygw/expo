// Regression tests covering P0 and P1 audit fixes (upstream parity, npm packaging, Harmony APIs & CLI UX).
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');

const root = path.resolve(__dirname, '../..');
const readJson = (rel) => JSON.parse(fs.readFileSync(path.join(root, rel), 'utf8'));
const readText = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');

test('P0-1: expo-dev-client, expo-network-addons, expo-dev-launcher do not hijack Android/iOS/Web entry points', () => {
  const devClient = readJson('apps/expo-example/node_modules/expo-dev-client/package.json');
  assert.equal(devClient['react-native'], undefined);
  assert.equal(devClient.main, 'build/DevClient.js');
  assert.equal(devClient.types, 'build/DevClient.d.ts');

  const devClientHarmony = readJson('packages/expo-dev-client/package.json');
  assert.equal(devClientHarmony.harmony.overlay, undefined);

  const netAddons = readJson('apps/expo-example/node_modules/expo-network-addons/package.json');
  assert.equal(netAddons['react-native'], undefined);
  assert.equal(netAddons.main, 'build/index.js');
  assert.equal(netAddons.types, 'build/index.d.ts');
  const netAddonsHarmony = readJson('packages/expo-network-addons/package.json');
  assert.equal(netAddonsHarmony.harmony.overlay, undefined);
  assert.equal(netAddonsHarmony.harmony.types, undefined);

  const logBoxHarmony = readJson('packages/@expo/log-box/package.json');
  assert.equal(logBoxHarmony.harmony.overlay, undefined);
  assert.equal(logBoxHarmony.harmony.types, undefined);

  const widgetsHarmony = readJson('packages/expo-widgets/package.json');
  assert.equal(widgetsHarmony.harmony.types, undefined);

  const devLauncher = readJson('packages/expo-dev-launcher/package.json');
  assert.equal(devLauncher.main, undefined);
  assert.equal(devLauncher.types, undefined);
  assert.equal(devLauncher.harmony.overlay, undefined);
  const devLauncherNative = readText(
    'packages/expo-dev-launcher/harmony/library/src/main/ets/DevLauncherModule.ets'
  );
  assert.match(devLauncherNative, /Name\('ExpoDevLauncher'\)/);
  assert.match(devLauncherNative, /AsyncFunction\('loadApp'/);
  assert.match(devLauncherNative, /OnURL\(/);
  assert.match(devLauncherNative, /new RegExp\(/);
  assert.match(devLauncherNative, /extractDevClientUrl/);
  assert.doesNotMatch(devLauncherNative, /isAvailable|getRecentApps/);

  const devMenuNative = readText(
    'packages/expo-dev-menu/harmony/library/src/main/ets/DevMenuModule.ets'
  );
  assert.match(devMenuNative, /OnDestroy\(/);
  assert.match(devMenuNative, /showFloatingActionButton/);
  assert.match(devMenuNative, /showsAtLaunch/);
  assert.match(devMenuNative, /ExpoDevDebugEnabled/);

  const devMenuOverlay = readText(
    'packages/expo/harmony/library/src/main/ets/DevMenuOverlay.ets'
  );
  assert.match(devMenuOverlay, /item\.shouldCollapse !== false/);

  const devMenuInterface = readText(
    'packages/expo-dev-menu-interface/harmony/library/src/main/ets/DevMenuInterface.ets'
  );
  assert.match(devMenuInterface, /Array\.isArray\(items\)/);
});

test('P0-2: Metro Harmony resolver & config are strictly scoped to platform === "harmony"', () => {
  const { createHarmonyResolver } = require(
    path.join(root, 'packages/@expo/metro-config/build/harmonyResolver.js')
  );
  let harmonyCalled = 0;
  let defaultCalled = 0;
  let lastHarmonyContext = null;
  const resolver = createHarmonyResolver(
    path.join(root, 'apps/expo-example'),
    (ctx, name, platform) => {
      harmonyCalled++;
      lastHarmonyContext = ctx;
      return { type: 'sourceFile', filePath: `/harmony/${name}` };
    },
    { '@expo-rnoh/expo-symbols': '/real/expo-symbols' }
  );
  const baseCtx = {
    originModulePath: '/app/index.js',
    extraNodeModules: {},
    resolveRequest: (_ctx, name, platform) => {
      defaultCalled++;
      return { type: 'sourceFile', filePath: `/default/${platform}/${name}` };
    },
  };

  for (const platform of ['ios', 'android', 'web']) {
    const res = resolver(baseCtx, '@react-native/assets-registry/registry', platform);
    assert.equal(res.filePath, `/default/${platform}/@react-native/assets-registry/registry`);
  }
  assert.equal(harmonyCalled, 0);
  assert.equal(defaultCalled, 3);

  const harmonyAssetRes = resolver(baseCtx, '@react-native/assets-registry/registry', 'harmony');
  assert.match(harmonyAssetRes.filePath, /AssetRegistry\.harmony\.js$/);
  assert.equal(harmonyCalled, 0);

  // AssetRegistry.harmony.js itself requires '@react-native/assets-registry/registry' as baseRegistry;
  // it must fall through rather than self-importing into an empty circular exports object.
  const baseRegistryRes = resolver(
    { ...baseCtx, originModulePath: harmonyAssetRes.filePath },
    '@react-native/assets-registry/registry',
    'harmony'
  );
  assert.equal(baseRegistryRes.filePath, '/harmony/@react-native/assets-registry/registry');
  assert.equal(harmonyCalled, 1);

  const harmonyRes = resolver(baseCtx, 'some-pkg', 'harmony');
  assert.equal(harmonyCalled, 2);
  assert.equal(harmonyRes.filePath, '/harmony/some-pkg');
  assert.equal(
    lastHarmonyContext.extraNodeModules['@expo-rnoh/expo-symbols'],
    '/real/expo-symbols'
  );

  const startSrc = readText('packages/@expo/cli/src/start/index.ts');
  const exportSrc = readText('packages/@expo/cli/src/export/index.ts');
  assert.doesNotMatch(startSrc, /EXPO_METRO_TARGET\s*=/);
  assert.doesNotMatch(exportSrc, /EXPO_METRO_TARGET\s*=/);

  const metroConfigSrc = readText('packages/@expo/metro-config/src/ExpoMetroConfig.ts');
  assert.match(metroConfigSrc, /assetRegistryPath:\s*'@react-native\/assets-registry\/registry'/);
  assert.match(metroConfigSrc, /harmony\[\\\\\/\]/);
});

test('P0-3: npm-published CLI packages are self-contained and peerDependencies use valid semver', () => {
  const doctor = readJson('packages/expo-doctor/package.json');
  assert.ok(
    doctor.dependencies?.['expo-env-info'],
    'expo-doctor must declare expo-env-info dependency'
  );

  const testRunner = readJson('packages/expo-test-runner/package.json');
  assert.ok(
    testRunner.dependencies?.['expo-modules-test-core'],
    'expo-test-runner must declare expo-modules-test-core dependency'
  );

  assert.ok(fs.existsSync(path.join(root, 'packages/install-expo-modules/bin/sdk-aliases.json')));
  assert.ok(fs.existsSync(path.join(root, 'packages/install-expo-modules/bin/metro.config.js')));

  const nightly = readJson('packages/create-expo-nightly/package.json');
  assert.ok(nightly.files.includes('harmony.cjs'));
  assert.ok(nightly.files.includes('bin'));
  assert.equal(nightly.bin['create-expo-nightly'], 'bin/create-expo-nightly.cjs');

  const semver = require(
    require.resolve('semver', { paths: [path.join(root, 'packages/@expo/cli')] })
  );
  const badPeers = [];
  for (const dir of ['packages', 'packages/@expo']) {
    for (const entry of fs.readdirSync(path.join(root, dir))) {
      const source = path.join(root, dir, entry, 'package.json');
      if (!fs.existsSync(source)) continue;
      const manifest = JSON.parse(fs.readFileSync(source, 'utf8'));
      // Upstream reference trees may carry workspace: ranges until npm packing.
      // Check the manifest the consumer actually installed instead.
      const installed = ['apps/expo-example', 'packages/@expo/cli']
        .map((base) => path.join(root, base, 'node_modules', manifest.name, 'package.json'))
        .find((candidate) => fs.existsSync(candidate));
      const file = !manifest.harmony?.alias && installed ? installed : source;
      const pkg = JSON.parse(fs.readFileSync(file, 'utf8'));
      assert.equal(pkg.name, manifest.name);
      assert.equal(pkg.version, manifest.version);
      for (const [dep, range] of Object.entries(pkg.peerDependencies || {})) {
        if (String(range).startsWith('workspace:') || String(range).startsWith('npm:')) {
          badPeers.push(`${file}: ${dep}=${range}`);
        }
        assert.ok(
          semver.validRange(range),
          `Invalid peerDependency semver in ${file}: ${dep}=${range}`
        );
      }
    }
  }
  assert.deepEqual(badPeers, []);

  const routerPeers = readJson(
    'apps/expo-example/node_modules/expo-router/package.json'
  ).peerDependencies;
  const router = readJson('packages/expo-router/package.json');
  assert.deepEqual(router.peerDependencies, {
    'expo-router': readJson('apps/expo-example/node_modules/expo-router/package.json').version,
    '@expo-rnoh/expo-modules-core': readJson('packages/expo-modules-core/package.json').version,
  });
  assert.equal(
    readJson('apps/expo-example/node_modules/@expo/log-box/package.json').name,
    '@expo/log-box'
  );
  assert.ok(semver.satisfies('57.0.5', routerPeers['@expo/log-box']));

  const expoPkg = readJson('packages/expo/package.json');
  assert.match(expoPkg.version, /^57\.0\.34-oh\.(?:[2-9]|[1-9]\d+)$/);
  assert.equal(readJson('packages/expo/harmony/oh-package.json5').version, expoPkg.version);
  assert.equal(readJson('packages/expo/harmony/library/oh-package.json5').version, expoPkg.version);

  const corePkg = readJson('apps/expo-example/node_modules/expo-modules-core/package.json');
  assert.equal(corePkg.name, 'expo-modules-core');
  assert.ok(corePkg.dependencies?.['expo-modules-jsi']);
  assert.equal(readJson('packages/expo-modules-core/package.json').dependencies, undefined);
});

test('P1-1: bundledNativeModules preserves upstream RN ecosystem versions and isolates GL/Camera Harmony hooks', () => {
  const bundled = readJson('packages/expo/bundledNativeModules.json');
  const expoPkg = readJson('packages/expo/package.json');
  assert.equal(bundled['react-native-gesture-handler'], '~2.32.0');
  assert.equal(bundled['react-native-safe-area-context'], '~5.7.0');
  assert.equal(bundled['react-native-screens'], '~4.26.0');
  assert.ok(bundled.expo.includes(expoPkg.version));

  const sdk = readJson('template-files/harmony-app/sdk.json');
  assert.equal(sdk.scripts.web, 'expo start --web');

  const gl = readText('packages/expo-gl/overlay/src/GLView.tsx');
  assert.match(
    gl,
    /if \(String\(Platform\.OS\) === 'harmony'\)[\s\S]*workletContextManager\.getContext/
  );

  const cam = readText('packages/expo-camera/overlay/src/CameraView.tsx');
  assert.match(cam, /process\.env\.EXPO_OS === 'harmony' && options\?\.pictureRef/);
});

test('P1-2 & P1-3: MediaLibrary, FileSystem, Router, @expo/ui universal, and Platform.OS dispatch fixes', () => {
  const mediaEts = readText(
    'packages/expo-media-library/harmony/library/src/main/ets/MediaLibraryModule.ets'
  );
  assert.match(mediaEts, /Constant\('MediaType'/);
  assert.match(mediaEts, /Constant\('SortBy'/);
  assert.match(mediaEts, /Constant\('CHANGE_LISTENER_NAME'[\s\S]*'mediaLibraryDidChange'/);
  assert.match(mediaEts, /AsyncFunction\('presentPermissionsPickerAsync'/);

  const mediaNext = readText(
    'packages/expo-media-library/harmony/library/src/main/ets/MediaLibraryNextModule.ets'
  );
  assert.match(mediaNext, /Class\('Asset'/);
  assert.match(mediaNext, /StaticAsyncFunction\('create'/);
  assert.match(mediaNext, /StaticAsyncFunction\('delete'/);
  assert.match(mediaNext, /AsyncFunction\('delete'/);

  const fsEts = readText(
    'packages/expo-file-system/harmony/library/src/main/ets/FileSystemModule.ets'
  );
  assert.match(fsEts, /AsyncFunction\('pickDirectoryAsync'/);
  const fsHarmony = readText('packages/expo-file-system/overlay/src/ExpoFileSystem.harmony.ts');
  assert.match(fsHarmony, /async pickDirectoryAsync\(/);

  for (const rel of [
    'packages/expo-router/overlay/src/color/materialColor.harmony.ts',
    'packages/expo-router/overlay/src/react-navigation/stack/views/GestureHandler.harmony.tsx',
    'packages/expo-router/overlay/src/react-navigation/elements/MaskedView.harmony.tsx',
    'packages/expo-router/overlay/src/layouts/stack-utils/toolbar/processHeaderItemsForPlatform.harmony.tsx',
    'packages/expo-router/overlay/src/layouts/stack-utils/toolbar/StackToolbarButton/native.harmony.tsx',
    'packages/expo-router/overlay/src/layouts/stack-utils/toolbar/StackToolbarMenu/native.harmony.tsx',
    'packages/expo-router/overlay/src/layouts/stack-utils/toolbar/StackToolbarSpacer/native.harmony.tsx',
    'packages/expo-router/overlay/src/layouts/stack-utils/toolbar/StackToolbarView/native.harmony.tsx',
  ]) {
    assert.ok(fs.existsSync(path.join(root, rel)), 'Missing ' + rel);
  }

  for (const rel of [
    'packages/expo-ui/overlay/src/universal/List/index.harmony.tsx',
    'packages/expo-ui/overlay/src/universal/TextInput/index.harmony.tsx',
    'packages/expo-ui/overlay/src/universal/ListItem/ListItem.harmony.tsx',
    'packages/expo-ui/overlay/src/universal/RNHostView/index.harmony.tsx',
  ]) {
    const src = readText(rel);
    assert.doesNotMatch(
      src,
      /overflow[XY]|boxSizing|outlineStyle|transitionProperty|fit-content|cursor:\s*'pointer'/
    );
  }

  assert.match(
    readText('packages/expo-audio/overlay/src/utils/options.ts'),
    /String\(Platform\.OS\) === 'harmony'/
  );
  assert.match(
    readText('packages/expo-cellular/overlay/src/Cellular.ts'),
    /String\(Platform\.OS\) === 'harmony'/
  );
  assert.match(
    readText('packages/expo-notifications/overlay/src/scheduleNotificationAsync.ts'),
    /String\(Platform\.OS\) === 'harmony'/
  );
  assert.match(
    readText('packages/expo-store-review/overlay/src/StoreReview.ts'),
    /String\(Platform\.OS\) === 'harmony'/
  );
  assert.match(readText('packages/expo-linking/overlay/src/Schemes.ts'), /harmony\?\.bundleName/);
});

test('P1-4: @expo/config enables harmony without outOfTreePlatforms while keeping Android/iOS/Web untouched', () => {
  const { getPlatformsFromConfig } = require(
    path.join(root, 'packages/@expo/config/build/Config.js')
  );
  assert.deepEqual(
    getPlatformsFromConfig(root, { platforms: ['android', 'ios', 'web', 'harmony'] }),
    ['android', 'ios', 'web', 'harmony']
  );
  assert.deepEqual(getPlatformsFromConfig(root, { platforms: ['android', 'ios', 'web', 'tvos'] }), [
    'android',
    'ios',
    'web',
  ]);

  const cliBin = readText('packages/@expo/cli/bin/cli.ts');
  assert.match(cliBin, /'build:harmony': buildHarmony/);

  for (const rel of [
    'packages/expo-doctor/bin/expo-doctor.js',
    'packages/expo-env-info/bin/expo-env-info.js',
    'packages/install-expo-modules/bin/install-expo-modules.js',
  ]) {
    assert.match(readText(rel), /@react-native-oh\/react-native-harmony/);
  }
});

test('writePrebuildTemplate writes template.tgz even when npm_config_dry_run=true', (t) => {
  const os = require('node:os');
  const { writePrebuildTemplate } = require('./templates.cjs');
  const outDir = fs.mkdtempSync(path.join(os.tmpdir(), 'expo-prebuild-dryrun-'));
  t.after(() => fs.rmSync(outDir, { recursive: true, force: true }));

  const prevDry = process.env.npm_config_dry_run;
  const prevCache = process.env.npm_config_cache;
  process.env.npm_config_dry_run = 'true';
  process.env.npm_config_cache = path.join(outDir, 'npm-cache');
  try {
    writePrebuildTemplate(outDir);
  } finally {
    if (prevDry === undefined) delete process.env.npm_config_dry_run;
    else process.env.npm_config_dry_run = prevDry;
    if (prevCache === undefined) delete process.env.npm_config_cache;
    else process.env.npm_config_cache = prevCache;
  }
  const tarball = path.join(outDir, 'template.tgz');
  assert.ok(fs.existsSync(tarball), 'template.tgz should exist on disk');
  assert.ok(fs.statSync(tarball).size > 1000, 'template.tgz should be non-empty');
});

test('HarmonyOS runtime.native.ts patches broken Hermes Date locale stubs without overriding valid ICU implementations', () => {
  const ts = require('typescript');
  const source = readText('packages/expo/src/winter/runtime.native.ts');
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  });

  const keys = ['toLocaleTimeString', 'toLocaleDateString', 'toLocaleString'];
  const originals = Object.fromEntries(
    keys.map((key) => [key, Object.getOwnPropertyDescriptor(Date.prototype, key)])
  );
  const prevExpoOs = process.env.EXPO_OS;
  const runRuntime = () => {
    const stubs = {
      'react-native/Libraries/Core/InitializeCore': {},
      '../../types': {},
      './AbortSignal': { installAbortSignalPatch() {} },
      './FormData': { installFormDataPatch() {} },
      './installGlobal': { installGlobal() {} },
      './fetch': { fetch() {} },
    };
    const stubRequire = (id) => {
      if (Object.hasOwn(stubs, id)) return stubs[id];
      throw new Error('Unexpected require in runtime.native.ts test: ' + id);
    };
    new Function('exports', 'require', 'FormData', 'AbortSignal', outputText)(
      {},
      stubRequire,
      function FormData() {},
      function AbortSignal() {}
    );
  };

  try {
    process.env.EXPO_OS = 'harmony';
    for (const key of keys) {
      Object.defineProperty(Date.prototype, key, {
        value: () => 'dateFormat not implemented\0',
        writable: true,
        configurable: true,
        enumerable: false,
      });
    }
    runRuntime();

    for (const key of keys) {
      const desc = Object.getOwnPropertyDescriptor(Date.prototype, key);
      assert.equal(desc.enumerable, false, key + ' should be non-enumerable');
      assert.equal(desc.writable, true, key + ' should be writable');
      assert.equal(desc.configurable, true, key + ' should be configurable');
    }

    const sample = new Date(2026, 11, 28, 11, 5, 9);
    assert.equal(sample.toLocaleTimeString(), '11:05:09');
    assert.equal(sample.toLocaleDateString(), '2026/12/28');
    assert.equal(sample.toLocaleString(), '2026/12/28 11:05:09');
    assert.ok(!sample.toLocaleString().includes('\0'));

    const invalid = new Date(NaN);
    for (const key of keys) {
      assert.equal(invalid[key](), 'Invalid Date', key + ' on invalid Date');
      assert.throws(() => Date.prototype[key].call({}), TypeError, key + ' on non-Date');
    }

    const validTime = () => '08:00:00';
    Object.defineProperty(Date.prototype, 'toLocaleTimeString', {
      value: validTime,
      writable: true,
      configurable: true,
      enumerable: false,
    });
    runRuntime();
    assert.equal(Date.prototype.toLocaleTimeString, validTime);
  } finally {
    if (prevExpoOs === undefined) delete process.env.EXPO_OS;
    else process.env.EXPO_OS = prevExpoOs;
    for (const key of keys) {
      if (originals[key]) Object.defineProperty(Date.prototype, key, originals[key]);
      else delete Date.prototype[key];
    }
  }
});

test('Harmony-only companion plugins (e.g. expo-clipboard) resolve to no-op on non-Harmony platforms and run companion plugin on Harmony', (t) => {
  const os = require('node:os');
  const { resolveConfigPluginFunctionWithInfo } = require(
    path.join(root, 'packages/@expo/config-plugins/build/utils/plugin-resolver.js')
  );
  const { PluginError } = require(
    path.join(root, 'packages/@expo/config-plugins/build/utils/errors.js')
  );

  const appRoot = fs.realpathSync(path.join(root, 'apps/expo-example'));
  const prevRoot = process.env.EXPO_HARMONY_PLUGIN_ROOT;
  const tmpApp = fs.mkdtempSync(path.join(os.tmpdir(), 'expo-harmony-only-plugin-'));
  t.after(() => fs.rmSync(tmpApp, { recursive: true, force: true }));

  try {
    // 1. Non-Harmony platform against workspace expo-example: no-op
    delete process.env.EXPO_HARMONY_PLUGIN_ROOT;
    const nonHarmony = resolveConfigPluginFunctionWithInfo(appRoot, 'expo-clipboard');
    assert.equal(nonHarmony.isPluginFile, false);
    assert.equal(typeof nonHarmony.plugin, 'function');
    const sampleConfig = { name: 'Demo', slug: 'demo' };
    assert.equal(nonHarmony.plugin(sampleConfig), sampleConfig);

    // 2. Harmony platform against workspace expo-example: companion app.plugin.js
    process.env.EXPO_HARMONY_PLUGIN_ROOT = appRoot;
    const harmony = resolveConfigPluginFunctionWithInfo(appRoot, 'expo-clipboard');
    assert.equal(harmony.isPluginFile, true);
    assert.match(harmony.pluginFile, /packages[\\/]expo-clipboard[\\/]app\.plugin\.js$/);

    // 3. Simulated published create-expo-oh project (catalog.json present, no resolution.json)
    delete process.env.EXPO_HARMONY_PLUGIN_ROOT;
    fs.mkdirSync(path.join(tmpApp, 'node_modules/expo/harmony'), { recursive: true });
    fs.writeFileSync(
      path.join(tmpApp, 'node_modules/expo/package.json'),
      JSON.stringify({ name: 'expo', version: '57.0.34-oh.14' })
    );
    fs.writeFileSync(
      path.join(tmpApp, 'node_modules/expo/harmony/catalog.json'),
      JSON.stringify({ modules: { 'expo-clipboard': { plugin: true } } })
    );
    fs.mkdirSync(path.join(tmpApp, 'node_modules/expo-clipboard'), { recursive: true });
    fs.writeFileSync(
      path.join(tmpApp, 'node_modules/expo-clipboard/package.json'),
      JSON.stringify({ name: 'expo-clipboard', version: '57.0.2', main: 'index.js' })
    );
    fs.writeFileSync(
      path.join(tmpApp, 'node_modules/expo-clipboard/index.js'),
      'module.exports = {};\n'
    );
    const simulated = resolveConfigPluginFunctionWithInfo(tmpApp, 'expo-clipboard');
    assert.equal(simulated.isPluginFile, false);
    assert.equal(typeof simulated.plugin, 'function');
    assert.equal(simulated.plugin(sampleConfig), sampleConfig);

    // 4. Unrelated non-plugin module NOT in catalog still throws INVALID_PLUGIN_TYPE
    fs.mkdirSync(path.join(tmpApp, 'node_modules/not-a-plugin'), { recursive: true });
    fs.writeFileSync(
      path.join(tmpApp, 'node_modules/not-a-plugin/package.json'),
      JSON.stringify({ name: 'not-a-plugin', version: '1.0.0', main: 'index.js' })
    );
    fs.writeFileSync(
      path.join(tmpApp, 'node_modules/not-a-plugin/index.js'),
      'module.exports = {};\n'
    );
    assert.throws(
      () => resolveConfigPluginFunctionWithInfo(tmpApp, 'not-a-plugin'),
      (err) => err instanceof PluginError && err.code === 'INVALID_PLUGIN_TYPE'
    );
  } finally {
    if (prevRoot === undefined) delete process.env.EXPO_HARMONY_PLUGIN_ROOT;
    else process.env.EXPO_HARMONY_PLUGIN_ROOT = prevRoot;
  }
});
