// Regression tests covering P0 and P1 audit fixes (upstream parity, npm packaging, Harmony APIs & CLI UX).
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');

const root = path.resolve(__dirname, '../..');
const readJson = (rel) => JSON.parse(fs.readFileSync(path.join(root, rel), 'utf8'));
const readText = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');

test('P0-1: expo-dev-client, expo-network-addons, expo-dev-launcher do not hijack Android/iOS/Web entry points', () => {
  const devClient = readJson('packages/expo-dev-client/package.json');
  assert.equal(devClient['react-native'], undefined);
  assert.equal(devClient.main, 'build/DevClient.js');
  assert.equal(devClient.types, 'build/DevClient.d.ts');

  const netAddons = readJson('packages/expo-network-addons/package.json');
  assert.equal(netAddons['react-native'], undefined);
  assert.equal(netAddons.main, 'build/index.js');
  assert.equal(netAddons.types, 'build/index.d.ts');

  const devLauncherIndex = readText('packages/expo-dev-launcher/index.js');
  assert.doesNotMatch(devLauncherIndex, /requireNativeModule/);
  const devLauncherHarmony = readText('packages/expo-dev-launcher/index.harmony.js');
  assert.match(devLauncherHarmony, /requireNativeModule\('ExpoDevLauncher'\)/);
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
  assert.equal(lastHarmonyContext.extraNodeModules['@expo-rnoh/expo-symbols'], '/real/expo-symbols');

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
  assert.ok(doctor.dependencies?.['expo-env-info'], 'expo-doctor must declare expo-env-info dependency');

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

  const semver = require(require.resolve('semver', { paths: [path.join(root, 'packages/@expo/cli')] }));
  const badPeers = [];
  for (const dir of ['packages', 'packages/@expo']) {
    for (const entry of fs.readdirSync(path.join(root, dir))) {
      const file = path.join(root, dir, entry, 'package.json');
      if (!fs.existsSync(file)) continue;
      const pkg = JSON.parse(fs.readFileSync(file, 'utf8'));
      for (const [dep, range] of Object.entries(pkg.peerDependencies || {})) {
        if (String(range).startsWith('workspace:') || String(range).startsWith('npm:')) {
          badPeers.push(`${file}: ${dep}=${range}`);
        }
        assert.ok(semver.validRange(range), `Invalid peerDependency semver in ${file}: ${dep}=${range}`);
      }
    }
  }
  assert.deepEqual(badPeers, []);

  const routerPeers = readJson('packages/expo-router/package.json').peerDependencies;
  assert.ok(semver.satisfies('57.0.5-oh.1', routerPeers['@expo/log-box']));
  assert.ok(semver.satisfies('57.0.5-oh.9', routerPeers['@expo/log-box']));
  assert.ok(semver.satisfies('57.0.5', routerPeers['@expo/log-box']));

  const expoPkg = readJson('packages/expo/package.json');
  assert.match(expoPkg.version, /^57\.0\.34-oh\.(?:[2-9]|[1-9]\d+)$/);
  assert.equal(readJson('packages/expo/harmony/oh-package.json5').version, expoPkg.version);
  assert.equal(readJson('packages/expo/harmony/library/oh-package.json5').version, expoPkg.version);

  const corePkg = readJson('packages/expo-modules-core/package.json');
  assert.equal(corePkg.dependencies?.['expo-modules-jsi'], undefined);
  assert.ok(corePkg.optionalDependencies?.['expo-modules-jsi']);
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

  const gl = readText('packages/expo-gl/src/GLView.tsx');
  assert.match(gl, /if \(String\(Platform\.OS\) === 'harmony'\)[\s\S]*workletContextManager\.getContext/);

  const cam = readText('packages/expo-camera/src/CameraView.tsx');
  assert.match(cam, /process\.env\.EXPO_OS === 'harmony' && options\?\.pictureRef/);
});

test('P1-2 & P1-3: MediaLibrary, FileSystem, Router, @expo/ui universal, and Platform.OS dispatch fixes', () => {
  const mediaEts = readText('packages/expo-media-library/harmony/library/src/main/ets/MediaLibraryModule.ets');
  assert.match(mediaEts, /this\.constants\['MediaType'\]/);
  assert.match(mediaEts, /this\.constants\['SortBy'\]/);
  assert.match(mediaEts, /this\.constants\['CHANGE_LISTENER_NAME'\] = 'mediaLibraryDidChange'/);
  assert.match(mediaEts, /this\.methods\.set\('presentPermissionsPickerAsync'/);

  const mediaNext = readText('packages/expo-media-library/src/ExpoMediaLibraryNext.harmony.ts');
  assert.match(mediaNext, /static async create\(/);
  assert.match(mediaNext, /static async delete\(/);
  assert.match(mediaNext, /async delete\(\)/);

  const fsEts = readText('packages/expo-file-system/harmony/library/src/main/ets/FileSystemModule.ets');
  assert.match(fsEts, /this\.methods\.set\('pickDirectoryAsync'/);
  const fsHarmony = readText('packages/expo-file-system/src/ExpoFileSystem.harmony.ts');
  assert.match(fsHarmony, /async pickDirectoryAsync\(/);

  for (const rel of [
    'packages/expo-router/src/color/materialColor.harmony.ts',
    'packages/expo-router/src/react-navigation/stack/views/GestureHandler.harmony.tsx',
    'packages/expo-router/src/react-navigation/elements/MaskedView.harmony.tsx',
    'packages/expo-router/src/layouts/stack-utils/toolbar/processHeaderItemsForPlatform.harmony.tsx',
    'packages/expo-router/src/layouts/stack-utils/toolbar/StackToolbarButton/native.harmony.tsx',
    'packages/expo-router/src/layouts/stack-utils/toolbar/StackToolbarMenu/native.harmony.tsx',
    'packages/expo-router/src/layouts/stack-utils/toolbar/StackToolbarSpacer/native.harmony.tsx',
    'packages/expo-router/src/layouts/stack-utils/toolbar/StackToolbarView/native.harmony.tsx',
  ]) {
    assert.ok(fs.existsSync(path.join(root, rel)), 'Missing ' + rel);
  }

  for (const rel of [
    'packages/expo-ui/src/universal/List/index.harmony.tsx',
    'packages/expo-ui/src/universal/TextInput/index.harmony.tsx',
    'packages/expo-ui/src/universal/ListItem/ListItem.harmony.tsx',
    'packages/expo-ui/src/universal/RNHostView/index.harmony.tsx',
  ]) {
    const src = readText(rel);
    assert.doesNotMatch(src, /overflow[XY]|boxSizing|outlineStyle|transitionProperty|fit-content|cursor:\s*'pointer'/);
  }

  assert.match(readText('packages/expo-audio/src/utils/options.ts'), /String\(Platform\.OS\) === 'harmony'/);
  assert.match(readText('packages/expo-cellular/src/Cellular.ts'), /String\(Platform\.OS\) === 'harmony'/);
  assert.match(readText('packages/expo-notifications/src/scheduleNotificationAsync.ts'), /String\(Platform\.OS\) === 'harmony'/);
  assert.match(readText('packages/expo-store-review/src/StoreReview.ts'), /String\(Platform\.OS\) === 'harmony'/);
  assert.match(readText('packages/expo-linking/src/Schemes.ts'), /harmony\?\.bundleName/);
});

test('P1-4: @expo/config enables harmony without outOfTreePlatforms while keeping Android/iOS/Web untouched', () => {
  const { getPlatformsFromConfig } = require(
    path.join(root, 'packages/@expo/config/build/Config.js')
  );
  assert.deepEqual(
    getPlatformsFromConfig(root, { platforms: ['android', 'ios', 'web', 'harmony'] }),
    ['android', 'ios', 'web', 'harmony']
  );
  assert.deepEqual(
    getPlatformsFromConfig(root, { platforms: ['android', 'ios', 'web', 'tvos'] }),
    ['android', 'ios', 'web']
  );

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
