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
    assert.equal(pkg.name, name);
    assert.equal(pkg.version, '57.0.36');
    assert.equal(pkg.dependencies.expo, '~57.0.34');
    assert.equal(pkg.harmony, undefined);
    for (const dirName of ['harmony-app', 'harmony-examples', 'harmony'])
      assert.equal(fs.existsSync(path.join(dir, dirName)), false);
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
    for (const spec of Object.values({ ...pkg.dependencies, ...pkg.devDependencies })) {
      assert.doesNotMatch(spec, /^(?:npm:@expo-rnoh|workspace:|file:|link:)/);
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
      assert.ok(!config.exclude?.includes('harmony-app'));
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
      const snapshot = path.join(output, 'apps', id + '.tgz');
      const fromTar = (file) =>
        execFileSync('tar', ['-xOf', snapshot, 'package/' + file], { maxBuffer: 16 * 1024 * 1024 });
      assert.deepEqual(JSON.parse(fromTar('package.json')), upstream);
      assert.deepEqual(JSON.parse(fromTar('app.json')).expo, upstreamApp);
      assert.equal(upstream.name, 'expo-template-' + id);
      const stage = path.join(temp, 'packages', id);
      const legacy = prepareTemplatePackage(stage, id, '@expo-rnoh');
      assert.equal(legacy.harmony.alias, upstream.name);
      assert.equal(legacy.main, upstream.main);
      assert.equal(readJson(path.join(stage, 'app.json')).expo.icon, upstreamApp.icon);
      for (const file of templates[id]) {
        const content = fs.readFileSync(path.join(origin, file));
        assert.deepEqual(fromTar(file), content, id + '/' + file);
        if (!file.includes('gradle'))
          assert.deepEqual(fs.readFileSync(path.join(stage, file)), content);
      }
    }
  } finally {
    fs.rmSync(temp, { recursive: true, force: true });
  }
});

test('the publication task includes all three bare projects and checks the release version', async () => {
  const { withTemplateForPublish } = require('./templates.cjs');
  const pkg = { name: '@expo-rnoh/expo-template-bare-minimum', version: '57.0.36-oh.6' };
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
