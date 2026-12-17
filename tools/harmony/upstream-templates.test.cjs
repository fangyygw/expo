// Exercise the original Expo template packages independently of the Harmony CLI bundle.
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { test } = require('node:test');

const root = path.resolve(__dirname, '../..');
const readJson = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));
test('the RNOH adapters retain separate matching JS runtimes without changing Android and iOS peers', () => {
  const { readPackage } = require('../../template-files/harmony-app/pnpmfile.cjs').hooks;
  for (const [name, version] of [
    ['react-native-worklets', '0.7.1'],
    ['react-native-reanimated', '4.2.1'],
  ]) {
    const adapter = {
      name: '@react-native-ohos/' + name,
      dependencies: { [name]: version },
      peerDependencies: { [name]: version },
    };
    const other = { ...structuredClone(adapter), name: 'other' };
    assert.deepEqual(readPackage(structuredClone(other)), other);
    const pkg = readPackage(adapter);
    assert.equal(pkg.peerDependencies[name], undefined);
    assert.equal(pkg.dependencies[name], version);
    assert.equal(pkg.dependencies['react-native-worklets'], '0.7.1');
  }
});
const templates = {
  default: ['src/app/_layout.tsx', 'src/app/index.tsx'],
  tabs: ['app/_layout.tsx', 'app/(tabs)/index.tsx'],
  blank: ['index.js', 'App.js'],
  'blank-typescript': ['index.ts', 'App.tsx'],
  'bare-minimum': ['index.js', 'App.js', 'android/settings.gradle', 'ios/Podfile'],
};

for (const [variant, required] of Object.entries(templates)) {
  const name = 'expo-template-' + variant;
  test(name + ' keeps its upstream entry and excludes Harmony sources from npm pack', (t) => {
    const dir = path.join(root, 'templates', name);
    const pkg = readJson(path.join(dir, 'package.json'));
    // A missing migration should not produce a false positive for isolation.
    const sources = ['harmony-app'];
    if (variant === 'bare-minimum') sources.push('harmony');
    if (variant === 'blank') sources.push('harmony-examples');
    for (const source of sources) {
      assert.ok(fs.readdirSync(path.join(dir, source)).length > 0, 'Missing ' + source);
    }

    const home = fs.mkdtempSync(path.join(os.tmpdir(), 'expo-upstream-pack-'));
    t.after(() => fs.rmSync(home, { recursive: true, force: true }));
    const stdout = execFileSync(
      process.platform === 'win32' ? 'npm.cmd' : 'npm',
      ['pack', '--dry-run', '--ignore-scripts', '--offline', '--json', '--no-update-notifier'],
      {
        cwd: dir,
        encoding: 'utf8',
        timeout: 30000,
        env: {
          PATH: process.env.PATH,
          HOME: home,
          USERPROFILE: home,
          npm_config_cache: path.join(home, 'cache'),
          npm_config_userconfig: path.join(home, '.npmrc'),
          npm_config_offline: 'true',
        },
      }
    );
    // npm 11 uses an array. npm 12 keys its JSON result by package name.
    const packed = Object.values(JSON.parse(stdout));
    assert.equal(packed.length, 1);
    assert.equal(packed[0].name, pkg.name);
    assert.equal(packed[0].version, pkg.version);
    const files = new Set(packed[0].files.map((file) => file.path.replaceAll('\\', '/')));
    for (const file of files) {
      assert.doesNotMatch(file, /^(?:harmony|harmony-app|harmony-examples)(?:\/|$)/);
      assert.doesNotMatch(file, /(?:^|\/)\.expo-rnoh-generated$|\.tgz$/);
    }
    for (const file of ['package.json', 'app.json', 'gitignore', ...required]) {
      assert.ok(files.has(file), 'Missing upstream file ' + file);
    }
    const versions = readJson(path.join(root, 'packages/expo/bundledNativeModules.json'));
    assert.ok(versions.expo.startsWith('npm:@expo-rnoh/expo@'));
    for (const [key, spec] of Object.entries({ ...pkg.dependencies, ...pkg.devDependencies })) {
      assert.doesNotMatch(spec, /^(?:workspace|file|link):/);
      if (versions[key]?.startsWith('npm:@expo-rnoh/') || spec.startsWith('npm:@expo-rnoh/')) {
        assert.equal(spec, versions[key], 'SDK alias mismatch for ' + key);
      }
    }
    if (variant === 'default' || variant === 'tabs') {
      assert.equal(pkg.main, 'expo-router/entry');
      assert.ok(pkg.dependencies['expo-router']);
    } else {
      assert.equal(pkg.main, required[0]);
      const entry = fs.readFileSync(path.join(dir, pkg.main), 'utf8');
      assert.match(entry, /registerRootComponent\(App\)/);
      assert.match(entry, /from ['"]\.\/App['"]/);
    }

    if (fs.existsSync(path.join(dir, 'tsconfig.json'))) {
      assert.ok(files.has('tsconfig.json'));
      const config = readJson(path.join(dir, 'tsconfig.json'));
      assert.equal(config.extends, 'expo/tsconfig.base');
      assert.ok(config.exclude.includes('harmony-app'));
      // An explicit exclude replaces, rather than extends, Expo's base exclusions.
      const base = readJson(path.join(root, 'packages/expo/tsconfig.base.json'));
      for (const entry of base.exclude) {
        assert.ok(config.exclude.includes(entry.replace('${configDir}/', '')), 'Missing ' + entry);
      }
    }
  });
}

test('SDK 57 Harmony template names and API entry points come from the upstream packages', () => {
  const { names, prepareAssets, prepareTemplatePackage } = require('./templates.cjs');
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'test-harmony-sources-'));
  try {
    const output = path.join(temp, 'snapshot');
    prepareAssets(output);
    assert.deepEqual([...names].sort(), [
      'bare-minimum',
      'blank',
      'blank-typescript',
      'default',
      'tabs',
    ]);
    for (const id of names) {
      const origin = path.join(root, 'templates', 'expo-template-' + id);
      const upstream = readJson(path.join(origin, 'package.json'));
      const upstreamApp = readJson(path.join(origin, 'app.json')).expo;
      const snapshot = path.join(output, 'apps', id);
      const stage = path.join(temp, 'packages', id);
      const manifest = prepareTemplatePackage(stage, id, '@expo-rnoh');
      assert.equal(upstream.name, '@expo-rnoh/expo-template-' + id);
      assert.equal(manifest.name, upstream.name);
      assert.equal(manifest.harmony.alias, upstream.harmony.alias);
      assert.match(upstream.version, /^57\.\d+\.\d+-oh\.[1-9]\d*$/);
      assert.equal(manifest.version, upstream.version);
      assert.equal(manifest.main, upstream.main);
      assert.equal(manifest.scripts['prebuild:harmony'], 'expo prebuild --platform harmony');
      for (const dep of Object.keys(upstream.dependencies ?? {})) {
        assert.ok(manifest.dependencies[dep], id + ' missing upstream dependency ' + dep);
      }
      for (const dir of [stage, snapshot]) {
        const appJson = readJson(path.join(dir, 'app.json')).expo;
        assert.deepEqual(appJson.platforms, ['android', 'ios', 'web', 'harmony']);
        if (upstreamApp.icon) assert.equal(appJson.icon, upstreamApp.icon);
        if (upstreamApp.experiments) assert.deepEqual(appJson.experiments, upstreamApp.experiments);
        assert.equal(fs.existsSync(path.join(dir, 'harmony-app')), false);
        for (const platform of ['android', 'ios', 'harmony'])
          assert.equal(manifest.scripts[platform], 'expo run:' + platform);
      }
      if (fs.existsSync(path.join(origin, 'tsconfig.json'))) {
        const upstreamTs = readJson(path.join(origin, 'tsconfig.json'));
        for (const dir of [stage, snapshot]) {
          const ts = readJson(path.join(dir, 'tsconfig.json'));
          if (upstreamTs.compilerOptions?.paths) {
            assert.deepEqual(ts.compilerOptions.paths, upstreamTs.compilerOptions.paths);
          }
          assert.ok(!ts.exclude.includes('harmony-app'));
          assert.ok(ts.exclude.includes('harmony'));
        }
      }
      assert.deepEqual(readJson(path.join(snapshot, 'template.json')), manifest);
      for (const file of templates[id]) {
        for (const dst of [stage, snapshot])
          assert.deepEqual(
            fs.readFileSync(path.join(dst, file)),
            fs.readFileSync(path.join(origin, file)),
            id + '/' + file
          );
      }
    }
  } finally {
    fs.rmSync(temp, { recursive: true, force: true });
  }
});

test('the publication task includes all three bare projects and checks the release version', async () => {
  const { withTemplateForPublish } = require('./templates.cjs');
  const pkg = readJson(path.join(root, 'templates/expo-template-bare-minimum/package.json'));
  let staged;
  await withTemplateForPublish(pkg.name, pkg.version, async (dir) => {
    staged = dir;
    const metadata = readJson(path.join(dir, 'package.json'));
    assert.equal(metadata.name, pkg.name);
    assert.equal(metadata.version, pkg.version);
    assert.ok(metadata.dependencies.expo.startsWith('npm:@expo-rnoh/expo@'));
    assert.ok(fs.existsSync(path.join(dir, 'harmony/entry/src/main/module.json5')));
    for (const file of [
      'ios/Podfile',
      'ios/.xcode.env',
      'android/gradlew',
      'android/settings.gradle',
    ])
      assert.ok(fs.existsSync(path.join(dir, file)));
    for (const name of [
      'harmony-app',
      'android/app/debug.keystore',
      'ios/Pods',
      'android/.gradle',
    ]) {
      assert.ok(!fs.existsSync(path.join(dir, name)));
    }
  });
  assert.ok(!fs.existsSync(staged));
  await assert.rejects(
    withTemplateForPublish(pkg.name, '57.0.36-oh.99', assert.fail),
    /identity differs/
  );
});
