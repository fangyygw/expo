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

test('expo-sharing Harmony config plugin registers ohos.want.action.sendData skills cleanly', async (t) => {
  const os = require('node:os');
  const { compileModsAsync } = require(
    path.join(root, 'packages/@expo/config-plugins/build/index.js')
  );
  const withSharingHarmony = require(path.join(root, 'packages/expo-sharing/app.plugin.js'));

  const setupProject = () => {
    const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'expo-sharing-harmony-plugin-'));
    t.after(() => fs.rmSync(tempRoot, { recursive: true, force: true }));
    const harmonyRoot = path.join(tempRoot, 'harmony');
    const moduleJsonPath = path.join(harmonyRoot, 'entry/src/main/module.json5');
    fs.mkdirSync(path.dirname(moduleJsonPath), { recursive: true });
    fs.writeFileSync(
      moduleJsonPath,
      JSON.stringify({
        module: {
          mainElement: 'EntryAbility',
          abilities: [
            {
              name: 'EntryAbility',
              exported: false,
              skills: [{ entities: ['entity.system.home'], actions: ['action.system.home'] }],
            },
          ],
        },
      })
    );
    return { tempRoot, harmonyRoot, moduleJsonPath };
  };

  // 1. Default {} or harmony.enabled=false are no-ops and register no non-Harmony mods
  const p0 = setupProject();
  const cEmpty = withSharingHarmony({ name: 'Demo', slug: 'demo' }, {});
  assert.equal(cEmpty.mods?.android, undefined);
  assert.equal(cEmpty.mods?.ios, undefined);
  await compileModsAsync(cEmpty, {
    projectRoot: p0.tempRoot,
    harmonyProjectRoot: p0.harmonyRoot,
    platforms: ['harmony'],
  });
  const m0 = JSON.parse(fs.readFileSync(p0.moduleJsonPath, 'utf8'));
  assert.equal(m0.module.abilities[0].skills.length, 1);

  const cDisabled = withSharingHarmony(
    { name: 'Demo', slug: 'demo' },
    { harmony: { enabled: false }, android: { enabled: true } }
  );
  assert.equal(cDisabled.mods?.harmony, undefined);

  // 2. Explicit harmony.enabled=true with utds and maxFileSupported
  const p1 = setupProject();
  const cHarmony = withSharingHarmony(
    { name: 'Demo', slug: 'demo' },
    { harmony: { enabled: true, utds: ['general.image', 'general.text'], maxFileSupported: 5 } }
  );
  assert.equal(cHarmony.mods?.android, undefined);
  assert.equal(cHarmony.mods?.ios, undefined);
  await compileModsAsync(cHarmony, {
    projectRoot: p1.tempRoot,
    harmonyProjectRoot: p1.harmonyRoot,
    platforms: ['harmony'],
  });
  const m1 = JSON.parse(fs.readFileSync(p1.moduleJsonPath, 'utf8'));
  assert.equal(m1.module.abilities[0].exported, true);
  assert.deepEqual(m1.module.abilities[0].skills[1], {
    actions: ['ohos.want.action.sendData'],
    uris: [
      { scheme: 'file', utd: 'general.image', maxFileSupported: 5 },
      { scheme: 'file', utd: 'general.text', maxFileSupported: 5 },
    ],
  });

  // 3. Fallback inference from android.enabled=true MIME types
  const p2 = setupProject();
  const cAndroid = withSharingHarmony(
    { name: 'Demo', slug: 'demo' },
    {
      android: {
        enabled: true,
        singleShareMimeTypes: ['text/plain'],
        multipleShareMimeTypes: ['image/*'],
      },
    }
  );
  await compileModsAsync(cAndroid, {
    projectRoot: p2.tempRoot,
    harmonyProjectRoot: p2.harmonyRoot,
    platforms: ['harmony'],
  });
  const m2 = JSON.parse(fs.readFileSync(p2.moduleJsonPath, 'utf8'));
  assert.deepEqual(m2.module.abilities[0].skills[1], {
    actions: ['ohos.want.action.sendData'],
    uris: [
      { scheme: 'file', utd: 'general.text', maxFileSupported: 1 },
      { scheme: 'file', utd: 'general.hyperlink', maxFileSupported: 1 },
      { scheme: 'file', utd: 'general.image', maxFileSupported: 10 },
    ],
  });
});

test('@expo/log-box implements ArkWeb ExpoLogBoxOverlay with RNOHErrorDialog fallback and fixed demo cases', () => {
  const logBoxEts = readText('packages/@expo/log-box/harmony/library/src/main/ets/LogBox.ets');
  for (const snippet of [
    'export struct ExpoLogBoxOverlay',
    'resource://rawfile/ExpoLogBox.bundle/index.html',
    "name: 'ReactNativeWebView'",
    '.javaScriptOnDocumentStart(',
    "actionId === 'onReload'",
    "actionId === 'fetchTextAsync'",
    "actionId === 'onCopyText'",
    'RNOHErrorDialog({ ctx: this.ctx })',
    'expo-harmony-logbox-style',
    'top:0 !important',
  ]) {
    assert.ok(logBoxEts.includes(snippet), `LogBox.ets missing expected snippet: ${snippet}`);
  }

  const expoErrorsEts = readText('packages/@expo/log-box/harmony/entry/ExpoErrors.ets');
  assert.match(expoErrorsEts, /import\s+\{\s*ExpoLogBoxOverlay\s*\}\s+from\s+'@expo-rnoh\/log-box'/);
  assert.match(expoErrorsEts, /ExpoLogBoxOverlay\(\{\s*devServerOrigin:\s*this\.devServerOrigin\s*\}\)/);

  const demoCase1 = readText('apps/expo-example/src/expo-log-box/cases/F-01-001.tsx');
  assert.doesNotMatch(demoCase1, /require\('@expo\/log-box'\)/);
  assert.match(demoCase1, /@expo\/log-box\/lib/);
  assert.match(demoCase1, /@expo\/log-box\/utils/);

  const demoCase2 = readText('apps/expo-example/src/expo-log-box/cases/F-01-002.tsx');
  assert.doesNotMatch(demoCase2, /ScenarioCase/);
  assert.match(demoCase2, /parseWebBuildErrors/);
});

test('expo-app-metrics achieves upstream SDK 57 parity and hooks native expo/fetch', () => {
  const coreIndex = readText('packages/expo-modules-core/harmony/library/Index.ets');
  assert.match(coreIndex, /ExpoNetworkHooks/);
  const fetchModule = readText('packages/expo/harmony/library/src/main/ets/FetchModule.ets');
  assert.match(fetchModule, /EXPO_APP_METRICS_SKIP_HEADER/);
  assert.match(fetchModule, /notifyNetworkRequestStarted/);
  assert.match(fetchModule, /notifyNetworkRequestCompleted/);

  const appMetricsModule = readText(
    'packages/expo-app-metrics/harmony/library/src/main/ets/AppMetricsModule.ets'
  );
  assert.match(appMetricsModule, /Class\('NetworkRequestObserver'/);
  assert.doesNotMatch(appMetricsModule, /Constant\('sessionId'/);
  assert.doesNotMatch(appMetricsModule, /Constant\('startDate'/);
  assert.match(appMetricsModule, /\/ 1000\.0/);
  assert.match(appMetricsModule, /writePendingErrorSync/);
  assert.match(appMetricsModule, /buildExceptionLogRecord/);
  assert.match(appMetricsModule, /MemoryUsageSnapshotRecord/);

  const appMetricsStore = readText(
    'packages/expo-app-metrics/harmony/library/src/main/ets/AppMetricsStore.ets'
  );
  assert.match(appMetricsStore, /FaultLogger\.query/);

  const errorBoundaryCase = readText('apps/expo-example/src/expo-app-metrics/cases/F-04-002.tsx');
  assert.doesNotMatch(errorBoundaryCase, /getAllCrashReports/);
  assert.match(errorBoundaryCase, /getMainSession\(\)\.getLogs\(\)/);
  assert.match(errorBoundaryCase, /js\.exception/);
});

test('expo-battery uses event-driven subscribeToEvent lifecycle and cross-platform F-04-003 check', () => {
  const batteryModule = readText(
    'packages/expo-battery/harmony/library/src/main/ets/BatteryModule.ets'
  );
  assert.match(batteryModule, /subscribeToEvent/);
  assert.match(batteryModule, /COMMON_EVENT_POWER_CONNECTED/);
  assert.match(batteryModule, /COMMON_EVENT_POWER_DISCONNECTED/);
  assert.match(batteryModule, /OnAppEntersForeground/);
  assert.match(batteryModule, /OnAppEntersBackground/);
  assert.match(batteryModule, /pendingUnsubscribe/);
  assert.match(batteryModule, /isBatteryPresent/);

  const startObservingMatch = batteryModule.match(/OnStartObserving\([\s\S]*?\}\);/);
  assert.ok(startObservingMatch, 'Expected OnStartObserving block in BatteryModule.ets');
  assert.doesNotMatch(startObservingMatch[0], /setInterval/);

  const batteryStateCase = readText('apps/expo-example/src/expo-battery/cases/F-04-003.tsx');
  assert.doesNotMatch(batteryStateCase, /value === API\.BatteryState\.UNKNOWN/);
});

test('expo-cellular and expo-keep-awake handle dual-SIM, RAT mapping, PLMN validation, and lifecycle', () => {
  const cellularModule = readText(
    'packages/expo-cellular/harmony/library/src/main/ets/CellularModule.ets'
  );
  assert.match(cellularModule, /async function hasActiveSim[\s\S]*?sim\.isSimActive\(slotId\)/);
  assert.match(cellularModule, /radio\.isRadioOn\(id\)/);
  assert.match(cellularModule, /radio\.getRadioTech\(id\)/);
  assert.match(cellularModule, /function mapRadioTechnology/);
  assert.match(cellularModule, /RADIO_TECHNOLOGY_LTE_CA/);
  assert.match(cellularModule, /RADIO_TECHNOLOGY_EVDO/);
  assert.match(cellularModule, /function isValidPlmnNumeric/);
  assert.match(cellularModule, /radio\.getSignalInformation\(id\)/);

  const keepAwakeModule = readText(
    'packages/expo-keep-awake/harmony/library/src/main/ets/KeepAwakeModule.ets'
  );
  assert.match(keepAwakeModule, /OnAppEntersBackground/);
  assert.match(keepAwakeModule, /OnAppEntersForeground/);
  assert.match(keepAwakeModule, /enqueueLifecycle/);
  assert.match(keepAwakeModule, /windowApplied/);
  assert.match(keepAwakeModule, /this\.destroyed/);

  const apiRunner = readText('apps/expo-example/src/validation/apiRunner.ts');
  assert.match(apiRunner, /k === 'activateKeepAwakeAsync' \|\| k === 'activateKeepAwake'/);
});

test('expo-brightness declares brightnessDidChange event, guards null settings, and restores system follow in apiRunner', () => {
  const brightnessModule = readText(
    'packages/expo-brightness/harmony/library/src/main/ets/BrightnessModule.ets'
  );
  assert.match(brightnessModule, /Expo\.brightnessDidChange/);
  assert.match(brightnessModule, /Events\(BRIGHTNESS_CHANGE_EVENT\)/);
  assert.match(brightnessModule, /function cleanSettingValue/);

  const apiRunner = readText('apps/expo-example/src/validation/apiRunner.ts');
  assert.match(apiRunner, /isUsingSystemBrightnessAsync/);
  assert.match(apiRunner, /restoreSystemBrightnessAsync/);

  const availabilityCase = readText('apps/expo-example/src/expo-brightness/cases/F-02-001.tsx');
  assert.match(availabilityCase, /Platform\.OS !== 'web' && !available/);

  const brightnessConfig = readText('apps/expo-example/src/expo-brightness/config.tsx');
  assert.match(brightnessConfig, /PermissionStatus:\s*'F-01-002'/);
});

test('expo-localization populates locale and calendar fields, uses event-driven lifecycle, and validates enums', () => {
  const localizationModule = readText(
    'packages/expo-localization/harmony/library/src/main/ets/LocalizationModule.ets'
  );
  for (const snippet of [
    'subscribeToEvent',
    'COMMON_EVENT_LOCALE_CHANGED',
    'COMMON_EVENT_TIME_CHANGED',
    'COMMON_EVENT_TIMEZONE_CHANGED',
    'OnAppEntersForeground',
    'OnAppEntersBackground',
    'systemDateTime.getTimezoneSync',
    'i18n.System.getTemperatureType',
    'i18n.System.getFirstDayOfWeek',
    'EmptyPayload',
  ]) {
    assert.ok(
      localizationModule.includes(snippet),
      `LocalizationModule.ets missing expected snippet: ${snippet}`
    );
  }
  const startObservingMatch = localizationModule.match(/OnStartObserving\([\s\S]*?\}\);/);
  assert.ok(startObservingMatch, 'Expected OnStartObserving block in LocalizationModule.ets');
  assert.doesNotMatch(startObservingMatch[0], /setInterval/);
  assert.doesNotMatch(localizationModule, /sendEvent\([^,]+,\s*true\)/);

  const calCase = readText('apps/expo-example/src/expo-localization/cases/F-01-003.tsx');
  assert.match(calCase, /CalendarIdentifier/);
  assert.match(calCase, /Weekday/);

  const webCryptoCase = readText(
    'apps/expo-example/src/expo-standard-web-crypto/cases/F-01-002.tsx'
  );
  assert.match(webCryptoCase, /polyfillWebCrypto/);
  assert.match(webCryptoCase, /finally/);
  assert.doesNotMatch(webCryptoCase, /CaseConditionError/);

  const webCryptoBounds = readText(
    'apps/expo-example/src/expo-standard-web-crypto/cases/F-01-003.tsx'
  );
  assert.match(webCryptoBounds, /Float32Array/);
  assert.match(webCryptoBounds, /65537/);
  assert.match(webCryptoBounds, /QuotaExceededError/);
  assert.match(webCryptoBounds, /Int32Array/);
});

test('expo-localization Harmony plugin sets/clears RTL and locale metadata and core wires I18nManager', () => {
  const pkg = JSON.parse(readText('packages/expo-localization/package.json'));
  assert.equal(pkg.harmony.plugin, true);
  assert.ok(pkg.files.includes('app.plugin.js'));

  const plugin = require(path.join(root, 'packages/expo-localization/app.plugin.js'));
  const moduleJson5 = {
    module: {
      mainElement: 'EntryAbility',
      abilities: [{ name: 'EntryAbility', metadata: [{ name: 'other', value: 'keep' }] }],
    },
  };
  plugin.setHarmonyLocalizationMetadata(
    { extra: { supportsRTL: false } },
    { supportsRTL: true, forcesRTL: false, supportedLocales: { harmony: ['zh-Hans-CN', 'en-US'] } },
    moduleJson5
  );
  const meta = moduleJson5.module.abilities[0].metadata;
  assert.deepEqual(meta, [
    { name: 'other', value: 'keep' },
    { name: plugin.HARMONY_SUPPORTS_RTL_KEY, value: 'true' },
    { name: plugin.HARMONY_FORCES_RTL_KEY, value: 'false' },
    { name: plugin.HARMONY_SUPPORTED_LOCALES_KEY, value: 'zh-Hans-CN,en-US' },
  ]);

  plugin.setHarmonyLocalizationMetadata({}, {}, moduleJson5);
  assert.deepEqual(moduleJson5.module.abilities[0].metadata, [{ name: 'other', value: 'keep' }]);

  assert.throws(
    () =>
      plugin.setHarmonyLocalizationMetadata(
        {},
        { supportedLocales: ['not_a_valid_locale!!!'] },
        moduleJson5
      ),
    /Invalid supportedLocales entry/
  );

  const localizationModule = readText(
    'packages/expo-localization/harmony/library/src/main/ets/LocalizationModule.ets'
  );
  assert.match(localizationModule, /OnCreate\(/);
  assert.match(localizationModule, /applyRTLPreferences/);
  assert.match(localizationModule, /this\.appContext\.allowRTL/);
  assert.match(localizationModule, /this\.appContext\.forceRTL/);

  const coreModule = readText(
    'packages/expo-modules-core/harmony/library/src/main/ets/ExpoModule.ets'
  );
  assert.match(coreModule, /public allowRTL:/);
  assert.match(coreModule, /public forceRTL:/);

  const corePackage = readText(
    'packages/expo-modules-core/harmony/library/src/main/ets/ExpoPackage.ets'
  );
  assert.match(corePackage, /getTurboModule<RNOHI18nManager>\('I18nManager'\)/);
});

test('expo-local-authentication preserves ACCESS_BIOMETRIC plugin permission and handles cancel, PIN_EXPIRED, and strong fallback', async () => {
  const os = require('node:os');
  const { compileModsAsync } = require(
    path.join(root, 'packages/@expo/config-plugins/build/index.js')
  );
  const plugin = require(path.join(root, 'packages/expo-local-authentication/app.plugin.js'));

  for (const props of [{}, { faceIDPermission: false }]) {
    const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'expo-local-auth-test-'));
    try {
      const harmonyRoot = path.join(tempRoot, 'harmony');
      const moduleJsonPath = path.join(harmonyRoot, 'entry/src/main/module.json5');
      fs.mkdirSync(path.dirname(moduleJsonPath), { recursive: true });
      fs.writeFileSync(
        moduleJsonPath,
        JSON.stringify({ module: { requestPermissions: [] } }),
        'utf8'
      );
      const cfg = plugin({ name: 'demo', slug: 'demo' }, props);
      assert.equal(cfg.mods?.ios, undefined);
      assert.equal(cfg.mods?.android, undefined);
      await compileModsAsync(cfg, {
        projectRoot: tempRoot,
        harmonyProjectRoot: harmonyRoot,
        platforms: ['harmony'],
      });
      const result = JSON.parse(fs.readFileSync(moduleJsonPath, 'utf8'));
      const names = result.module.requestPermissions.map((p) => p.name);
      assert.ok(
        names.includes('ohos.permission.ACCESS_BIOMETRIC'),
        `Expected ACCESS_BIOMETRIC for props=${JSON.stringify(props)}`
      );
    } finally {
      fs.rmSync(tempRoot, { recursive: true, force: true });
    }
  }

  const ets = readText(
    'packages/expo-local-authentication/harmony/library/src/main/ets/LocalAuthenticationModule.ets'
  );
  assert.match(ets, /private finishActive\(reason: string\): void/);
  assert.match(ets, /this\.finishActive\('app_cancel'\)/);
  assert.match(ets, /code === userAuth\.UserAuthResultCode\.PIN_EXPIRED/);
  assert.match(ets, /const INVALID_PARAM_CODE = 401;/);
  assert.match(ets, /const USER_AUTH_INVALID_PARAM_CODE = 12500008;/);
  assert.match(ets, /biometricLevel === STRONG && isSupported\(PIN, true, NORMAL\)/);
});

test('expo-sms uses explicit MMS Want with contactObjects, waits for foreground return, and fixes scenarios mapping', () => {
  const smsEts = readText('packages/expo-sms/harmony/library/src/main/ets/SMSModule.ets');
  for (const snippet of [
    "MMS_BUNDLE_NAME = 'com.ohos.mms'",
    "MMS_ABILITY_NAME = 'com.ohos.mms.MainAbility'",
    "'contactObjects': JSON.stringify(contacts)",
    "'pageFlag': 'conversation'",
    'OnAppEntersBackground',
    'OnAppEntersForeground',
    'OnDestroy',
    'ERR_SMS_ATTACHMENT',
    'ERR_SMS_UNAVAILABLE',
    'ERR_SMS_IN_PROGRESS',
    'ERR_SMS_SEND_FAILED',
  ]) {
    assert.ok(smsEts.includes(snippet), `SMSModule.ets missing expected snippet: ${snippet}`);
  }
  assert.doesNotMatch(smsEts, /encodeURIComponent\(\s*(?:number|item|recipient)/);

  const scenarios = readText('apps/expo-example/src/validation/scenarios.ts');
  assert.match(scenarios, /'expo-sms':\s*\['F-01-001'\]/);
});

test('host-options injects action.ohos.push.listener skill when pushKitEnabled without duplicating', () => {
  const os = require('node:os');
  const configureHost = require(
    path.join(root, 'packages/@expo/cli/src/run/harmony/host-options.cjs')
  );
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'expo-push-skill-'));
  try {
    const etsDir = path.join(tmpDir, 'entry/src/main/ets');
    const rawDir = path.join(tmpDir, 'entry/src/main/resources/rawfile');
    const pagesDir = path.join(etsDir, 'pages');
    fs.mkdirSync(pagesDir, { recursive: true });
    fs.mkdirSync(rawDir, { recursive: true });
    fs.writeFileSync(
      path.join(pagesDir, 'Index.ets'),
      'struct Index {\n  build() {\n    ExpoRoot({})\n  }\n}\n'
    );
    const manifest = {
      module: {
        abilities: [
          {
            name: 'EntryAbility',
            skills: [{ actions: ['action.system.home'] }],
          },
        ],
      },
    };
    const packages = new Map([['expo-notifications', path.join(root, 'packages/expo-notifications')]]);
    const exp = { harmony: { pushKitEnabled: true } };
    const args = {
      packages,
      nativeName: (n) => `@expo-rnoh/${n}`,
      dev: false,
      buildMode: 'release',
      ets: etsDir,
      raw: rawDir,
      app: tmpDir,
      manifest,
      exp,
    };
    configureHost(args);
    configureHost(args);
    const pushSkills = manifest.module.abilities[0].skills.filter(
      (s) => Array.isArray(s.actions) && s.actions.includes('action.ohos.push.listener')
    );
    assert.equal(pushSkills.length, 1);
    assert.match(
      fs.readFileSync(path.join(etsDir, 'EntryAbility.ets'), 'utf8'),
      /installExpoPush\(this\)/
    );
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('Four-package HarmonyOS audit fixes stay intact across secure-store, image-picker, media-library, and sqlite', () => {
  const secureStoreEts = readText(
    'packages/expo-secure-store/harmony/library/src/main/ets/SecureStoreModule.ets'
  );
  assert.match(secureStoreEts, /CANCELED_FROM_WIDGET/);
  assert.match(secureStoreEts, /User canceled the authentication/);
  assert.match(secureStoreEts, /RAW_UTF8_PREFIX\s*=\s*0x00/);
  assert.match(secureStoreEts, /DATA_LABEL_CRITICAL_1/);
  assert.match(secureStoreEts, /this\.cancelActive\(\)/);
  assert.match(secureStoreEts, /await asset\.add\(/);
  assert.match(secureStoreEts, /await asset\.query\(/);
  assert.match(secureStoreEts, /await asset\.remove\(/);
  assert.match(
    secureStoreEts,
    /AsyncFunction\('getValueWithKeyAsync'[\s\S]*?const row = await this\.readAssetRowAsync\(key, options\);[\s\S]*?return decodeSecret\(data\);/
  );
  assert.match(secureStoreEts, /ReturnType\.ATTRIBUTES/);
  assert.match(secureStoreEts, /ERR_SECURESTORE_INVALID_ARGUMENT/);
  assert.match(secureStoreEts, /inspectAssetAuthStateAsync/);
  assert.match(secureStoreEts, /inspectAssetAuthStateSync/);
  assert.match(secureStoreEts, /asset\.ErrorCode\.SERVICE_UNAVAILABLE/);

  const imagePickerEts = readText(
    'packages/expo-image-picker/harmony/library/src/main/ets/ImagePickerModule.ets'
  );
  assert.match(imagePickerEts, /metadata\.videoOrientation/);
  assert.match(imagePickerEts, /profile\.saveUri/);
  assert.match(imagePickerEts, /SystemCapability\.Multimedia\.Camera\.Core/);
  assert.match(imagePickerEts, /replaceExtension\(asset\.fileName, '\.jpg'\)/);
  assert.match(imagePickerEts, /skipLossyReencode/);
  const imagePickerManifest = JSON.parse(
    readText('packages/expo-image-picker/harmony/library/src/main/module.json5')
  );
  assert.equal(imagePickerManifest.module.requestPermissions, undefined);

  const mediaEts = readText(
    'packages/expo-media-library/harmony/library/src/main/ets/MediaLibraryModule.ets'
  );
  assert.match(mediaEts, /if \(!this\.hasDeclaredPermission\(target\)\)/);
  assert.match(mediaEts, /AUDIO_EXTENSIONS/);
  assert.match(mediaEts, /stripUriQueryAndHash/);
  assert.match(mediaEts, /decodeURIComponent/);
  assert.match(mediaEts, /presentPermissionsPicker is only available on Android 14\+ and iOS/);
  assert.match(mediaEts, /E_NO_PERMISSIONS/);
  assert.match(mediaEts, /emitChangeIfNoObserver/);
  assert.match(mediaEts, /normalizedRef === 'SOUTH'/);
  assert.match(mediaEts, /normalizedRef === 'WEST'/);
  assert.match(mediaEts, /if \(!uri\)\s*\{\s*this\.applySortBy/);

  const mediaNextEts = readText(
    'packages/expo-media-library/harmony/library/src/main/ets/MediaLibraryNextModule.ets'
  );
  assert.doesNotMatch(mediaNextEts, /if \(asset\.record !== null\)/);
  assert.match(mediaNextEts, /this\.findAlbum\(albumArg\.id, false\)/);

  const sqliteEts = readText('packages/expo-sqlite/harmony/library/src/main/ets/SQLiteModule.ets');
  assert.match(sqliteEts, /Constant\('defaultDatabaseDirectory', \(\): string => context\.ability\.filesDir \+ '\/SQLite'\)/);
  assert.match(sqliteEts, /ERR_SQLITE_NOT_FOUND/);

  const sqliteCpp = readText('packages/expo-sqlite/harmony/library/src/main/cpp/ExpoSQLite.cpp');
  const hostCpp = readText('apps/expo-example/harmony/entry/src/main/cpp/ExpoSQLite.cpp');
  assert.equal(sqliteCpp, hostCpp, 'Host ExpoSQLite.cpp must match package copy byte-for-byte');
  assert.match(sqliteCpp, /std::mutex mutex;/);
  assert.match(sqliteCpp, /!owner->statements\.empty\(\)/);
  assert.match(sqliteCpp, /case SQLITE_INSERT:/);
  assert.match(sqliteCpp, /case SQLITE_UPDATE:/);
  assert.match(sqliteCpp, /case SQLITE_DELETE:/);
  assert.match(sqliteCpp, /op == "all"/);
  assert.match(sqliteCpp, /op == "loadExtension"/);
  assert.match(sqliteCpp, /exsqlite3_load_extension\(/);

  const sqliteOverlay = readText('packages/expo-sqlite/overlay/src/ExpoSQLite.harmony.ts');
  assert.match(sqliteOverlay, /call<SQLiteColumnValues\[\]>\('all'/);
  assert.match(sqliteOverlay, /\[path, watch, finalizeUnused\]/);
  assert.match(sqliteOverlay, /call\('loadExtension', this\.handle, libPath/);

  const templateCmake = readText('template-files/harmony-host/entry/src/main/cpp/CMakeLists.txt');
  const hostCmake = readText('apps/expo-example/harmony/entry/src/main/cpp/CMakeLists.txt');
  assert.doesNotMatch(templateCmake, /SQLITE_OMIT_LOAD_EXTENSION/);
  assert.doesNotMatch(hostCmake, /SQLITE_OMIT_LOAD_EXTENSION/);

  const remoteOverlay = readText('packages/expo-sqlite/overlay/src/HarmonyRemote.ts');
  assert.match(remoteOverlay, /if \(this\.finalized\) throw new Error\('Statement has been finalized'\)/);
});

test('13-package batch adaptation, lifecycle, plugin, and cross-platform demo fixes', () => {
  const imageLoader = readText(
    'packages/expo-image-loader/harmony/library/src/main/ets/ImageLoader.ets'
  );
  assert.match(imageLoader, /applyExifOrientation/);
  assert.match(imageLoader, /activeOps/);
  assert.match(imageLoader, /ERR_IMAGE_SOURCE/);

  const manipOverlay = readText(
    'packages/expo-image-manipulator/overlay/src/NativeImageManipulatorModule.harmony.ts'
  );
  assert.match(manipOverlay, /private released = false/);

  const docPicker = readText(
    'packages/expo-document-picker/harmony/library/src/main/ets/DocumentPickerModule.ets'
  );
  assert.match(docPicker, /OnDestroy/);
  assert.match(docPicker, /ERR_DOCUMENT_PICKER_UNAVAILABLE/);

  const videoThumb = readText(
    'packages/expo-video-thumbnails/harmony/library/src/main/ets/VideoThumbnailsModule.ets'
  );
  assert.match(videoThumb, /ERR_VIDEO_THUMBNAIL_UNAVAILABLE/);
  assert.match(videoThumb, /fetchRemoteFrameDirect|downloadRemoteVideo/);

  const calManifest = JSON.parse(
    readText('packages/expo-calendar/harmony/library/src/main/module.json5')
  );
  assert.equal(calManifest.module.requestPermissions, undefined);
  assert.match(readText('packages/expo-calendar/app.plugin.js'), /withDangerousMod/);
  assert.match(
    readText('packages/expo-calendar/harmony/library/src/main/ets/CalendarModule.ets'),
    /hasDeclaredPermission/
  );

  const contactsEts = readText(
    'packages/expo-contacts/harmony/library/src/main/ets/ContactsModule.ets'
  );
  assert.match(contactsEts, /legacyMode: boolean = false/);
  assert.match(contactsEts, /toLegacyDate/);
  assert.match(
    readText('apps/expo-example/src/expo-contacts/cases/F-05-002.tsx'),
    /setJobTitle/
  );

  const glCpp = readText('packages/expo-gl/harmony/library/src/main/cpp/ExpoGL.cpp');
  assert.match(glCpp, /closeMutex/);
  assert.match(
    readText('packages/expo-gl/harmony/library/src/main/ets/GLSurface.ets'),
    /onSurfaceDestroy/
  );

  const mapsManifest = JSON.parse(
    readText('packages/expo-maps/harmony/library/src/main/module.json5')
  );
  assert.equal(
    (mapsManifest.module.requestPermissions ?? []).some((p) =>
      String(p.name).includes('LOCATION')
    ),
    false
  );
  assert.match(readText('packages/expo-maps/app.plugin.js'), /withDangerousMod/);
  assert.match(
    readText('packages/expo-maps/harmony/library/src/main/ets/MapSurface.ets'),
    /unregisterEvents/
  );

  assert.match(
    readText('packages/expo-widgets/harmony/entry/ExpoCard.ets'),
    /@LocalStorageProp\('textColor'\)/
  );
  assert.match(
    readText('packages/expo-widgets/harmony/entry/ExpoFormExtension.ets'),
    /onCastToNormalForm/
  );
  assert.match(
    readText('packages/@expo/cli/src/run/harmony/build-hap.cjs'),
    /existingFormIndex/
  );

  assert.match(
    readText('packages/expo-ui/harmony/library/src/main/ets/ControlSurface.ets'),
    /programmaticSheetClose/
  );
  assert.match(
    readText('packages/expo-glass-effect/overlay/src/GlassView.harmony.tsx'),
    /processColor/
  );
  const livePhotoSurface = readText(
    'packages/expo-live-photo/harmony/library/src/main/ets/LivePhotoSurface.ets'
  );
  assert.match(livePhotoSurface, /pendingHint/);
  assert.doesNotMatch(livePhotoSurface, /this\.muted = nextMuted;\s*if \(this\.playing\)/);
  assert.match(
    readText('packages/expo-live-photo/overlay/src/LivePhotoView.harmony.tsx'),
    /pointerEvents === 'none'/
  );
  const meshSurface = readText(
    'packages/expo-mesh-gradient/harmony/library/src/main/ets/MeshSurface.ets'
  );
  assert.match(meshSurface, /HitTestMode\.None/);
  assert.match(meshSurface, /LengthMetricsUnit\.PX/);
});
