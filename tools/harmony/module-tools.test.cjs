const assert = require('node:assert/strict');
const { test } = require('node:test');
const fs = require('node:fs');
const { spawnSync } = require('node:child_process');
const os = require('node:os');
const path = require('node:path');
const { createModule } = require('../../packages/create-expo-module/bin/harmony.cjs');
const {
  prepareTemplate,
} = require('../../packages/create-expo-module/scripts/prepare-template.cjs');
const {
  registryAliases,
  companionVersions,
  releaseName,
  revisionAlias,
  syncNativeRevision,
} = require('./bundled-versions.cjs');
const { compatibleRevision } = require('../../packages/@expo/cli/src/run/harmony/revisions.cjs');
const { diagnose } = require('../../packages/expo-doctor/bin/harmony.cjs');
const {
  parseRun,
  validateReport,
  createRunCollector,
} = require('../../packages/expo-modules-test-core/harmony.cjs');

test('rotating device logs preserve only contiguous assertions from one process and run', () => {
  const collect = createRunCollector('run');
  const begin = 'EXPO_CHECK_BEGIN run 2 1 2';
  const one = 'EXPO_CHECK PASS demo / F-01-001';
  const two = 'EXPO_CHECK PASS demo / F-01-002';
  const end = 'EXPO_CHECK_END 2';
  const join = (...lines) => lines.join('\n');
  assert.equal(collect('1', join('ignored', begin, one)), join(begin, one));
  assert.equal(collect('1', join(one, two)), join(begin, one, two));
  assert.equal(parseRun(collect('1', join(two, end)), 'run').rows.length, 2);
  assert.equal(collect('2', join(two, end)), '');
  collect('2', join(begin, one));
  assert.equal(collect('2', join(one, 'EXPO_CHECK_BEGIN other 2 1 2', two, end)), '');
  collect('2', join(begin, one));
  assert.throws(() => collect('2', join(two, end)), /continuity/);
  assert.throws(() => parseRun(collect('3', join(begin, one, one, end)), 'run'), /Duplicate/);
});
const { apply, generate } = require('../../packages/patch-project/bin/harmony.cjs');
const { compileModsAsync } = require('../../packages/@expo/config-plugins');
require('./companion/local.cjs')(path.resolve(__dirname, '../../apps/expo-example'));
const withBuildProperties = require('../../packages/expo-build-properties/app.plugin.js');

function app(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'expo-module-tools-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  return root;
}
function write(file, data) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(data, null, 2) + '\n');
}

// Exercise both package managers in the actual package directory, including prepack.
for (const manager of ['pnpm', 'npm']) {
  test(manager + ' packs the native Router sources needed for autolinking', (t) => {
    const dest = app(t);
    const cwd = path.resolve(__dirname, '../../packages/expo-router');
    const upstream = path.resolve(__dirname, '../../apps/expo-example/node_modules/expo-router');
    const result = spawnSync(
      process.platform === 'win32' ? manager + '.cmd' : manager,
      ['pack', '--pack-destination', dest],
      {
        cwd,
        encoding: 'utf8',
        env: {
          ...process.env,
          npm_config_ignore_scripts: 'false',
          npm_config_offline: 'true',
          npm_config_cache: path.join(dest, 'cache'),
        },
      }
    );
    assert.equal(result.status, 0, result.stderr || result.stdout);
    const archives = fs.readdirSync(dest).filter((entry) => entry.endsWith('.tgz'));
    assert.equal(archives.length, 1);
    const meta = spawnSync('tar', ['-xOf', path.join(dest, archives[0]), 'package/package.json'], {
      encoding: 'utf8',
    });
    assert.equal(meta.status, 0, meta.stderr);
    const manifest = JSON.parse(fs.readFileSync(path.join(cwd, 'package.json'), 'utf8'));
    // pnpm 10 omits the prepack hook after executing it.
    if (manager === 'pnpm') delete manifest.scripts.prepack;
    assert.deepEqual(JSON.parse(meta.stdout), manifest);
    const listing = spawnSync('tar', ['tf', path.join(dest, archives[0])], { encoding: 'utf8' });
    assert.equal(listing.status, 0, listing.stderr);
    const files = new Set(listing.stdout.split(/\r?\n/));
    for (const file of [
      'harmony/library/src/main/module.json5',
      'harmony/library/src/main/ets/RouterModule.ets',
      'overlay/build/native-tabs/NativeTabsView.harmony.js',
      'harmony/library.har',
    ])
      assert.ok(files.has('package/' + file), 'Missing ' + file);
    for (const file of [
      'android/src/main/java/expo/modules/router/ExpoRouterModule.kt',
      'ios/ExpoRouter.podspec',
    ])
      assert.ok(fs.existsSync(path.join(upstream, file)), 'Missing upstream ' + file);
    assert.doesNotMatch(listing.stdout, /^package\/(ios|android|src|plugin\/src)\//m);
  });
}
test('publishing a fix updates both Harmony manifests but keeps dependency minimums', (t) => {
  const root = app(t);
  const name = '@expo-rnoh/expo-video';
  const project = path.join(root, 'harmony/oh-package.json5');
  const library = path.join(root, 'harmony/library/oh-package.json5');
  const deps = { '@expo-rnoh/expo-modules-core': '57.0.26-oh.1' };
  write(project, { version: '57.0.5-oh.1', dependencies: { [name]: './library' } });
  write(library, { name, version: '57.0.5-oh.1', dependencies: deps });
  syncNativeRevision(root, name, '57.0.5-oh.2');
  for (const file of [project, library]) {
    assert.equal(JSON.parse(fs.readFileSync(file)).version, '57.0.5-oh.2');
  }
  assert.deepEqual(JSON.parse(fs.readFileSync(library)).dependencies, deps);
  assert.throws(() => syncNativeRevision(root, 'wrong', '57.0.5-oh.3'), /identity/);
});

test('HAR dependency minimums accept only compatible revisions of the same upstream version', () => {
  for (const version of ['57.0.5-oh.2', '57.0.5-oh.3', '57.0.5-oh.10'])
    assert.ok(compatibleRevision(version, '57.0.5-oh.2'));
  for (const version of [undefined, '57.0.5-oh.1', '57.0.6-oh.2', '57.0.5-rc.3', '57.0.5'])
    assert.equal(compatibleRevision(version, '57.0.5-oh.2'), false);
});
test('native packages include their release HAR in npm and keep it out of Git', () => {
  const root = path.resolve(__dirname, '../..');
  const rules = fs.readFileSync(
    path.join(root, 'packages/expo-module-template/harmony/npmignore'),
    'utf8'
  );
  assert.match(rules, /^!\/library\.har$/m);
  const manifests = fs.globSync(['packages/*/package.json', 'packages/@expo/*/package.json'], {
    cwd: root,
  });
  let checked = 0;
  for (const file of manifests) {
    const pkg = require(path.join(root, file));
    if (pkg.harmony?.companion ? !pkg.harmony.native : !pkg.scripts?.['harmony:build']) continue;
    const native = path.resolve(root, path.dirname(file), 'harmony');
    if (pkg.files)
      assert.ok(
        pkg.files.includes(pkg.harmony?.companion ? 'harmony/library.har' : 'harmony'),
        file + ' lacks the release HAR'
      );
    assert.match(fs.readFileSync(path.join(native, '.gitignore'), 'utf8'), /^\*\.har$/m);
    assert.equal(fs.readFileSync(path.join(native, '.npmignore'), 'utf8'), rules, file);
    checked++;
  }
  assert.ok(checked > 0);
});

test('only app and module initializers use the unscoped -oh CLI names', () => {
  const aliases = registryAliases('@expo-rnoh', true);
  assert.ok(!Object.hasOwn(aliases, 'harmony-tools'));
  for (const key of ['create-expo', 'create-expo-module']) {
    const manifest = require('../../packages/' + key + '/package.json');
    assert.equal(manifest.name, key + '-oh');
    assert.deepEqual(Object.keys(manifest.bin), [manifest.name]);
    assert.equal(aliases[key], revisionAlias(key + '-oh', manifest.version));
    assert.equal(releaseName(key, '@another-scope'), manifest.name);
  }
  assert.match(aliases['expo-module-template'], /^npm:@expo-rnoh\/expo-module-template@>=57\./);
  assert.equal(releaseName('@expo/config'), '@expo-rnoh/config');
});

test('installed module initializer only reads its own Harmony template, without npm or a monorepo', (t) => {
  const root = app(t);
  const dir = path.join(root, 'node_modules/create-expo-module-oh');
  const source = path.resolve(__dirname, '../../packages/create-expo-module');
  const bundle = path.join(dir, 'build/harmony-template');
  fs.mkdirSync(path.dirname(bundle), { recursive: true });
  fs.copyFileSync(path.join(source, 'build/index.js'), path.join(dir, 'build/index.js'));
  fs.mkdirSync(dir, { recursive: true });
  fs.cpSync(path.join(source, 'bin'), path.join(dir, 'bin'), { recursive: true });
  fs.copyFileSync(path.join(source, 'package.json'), path.join(dir, 'package.json'));
  // A sibling with the upstream name must never be selected, even if the bundle is broken.
  const decoy = path.join(root, 'node_modules/expo-module-template');
  prepareTemplate(decoy);
  fs.writeFileSync(path.join(decoy, 'harmony/upstream.txt'), 'decoy');
  const run = (...args) =>
    spawnSync(
      process.execPath,
      [path.join(dir, 'bin/create-expo-module.js'), '--no-install', '--no-git', '--yes', ...args],
      {
        cwd: root,
        encoding: 'utf8',
        env: { PATH: '', npm_config_offline: 'true' },
      }
    );
  const missing = run('missing');
  assert.notEqual(missing.status, 0);
  assert.match(missing.stderr, /Missing bundled template/);
  assert.equal(fs.existsSync(path.join(root, 'missing')), false);
  prepareTemplate(bundle);
  const { aliases } = JSON.parse(fs.readFileSync(path.join(bundle, 'template.json'), 'utf8'));
  const versions = companionVersions();
  for (const key of ['expo-modules-core', '@expo/ui']) {
    assert.equal(aliases[key], versions[key]);
    assert.match(aliases[key], /^57\./);
  }
  for (const key of ['@expo/package-manager', 'expo-apple-authentication', 'expo-processing']) {
    assert.equal(aliases[key], undefined);
  }
  const created = run('my-sensor');
  assert.equal(created.status, 0, created.stderr);
  const example = JSON.parse(fs.readFileSync(path.join(root, 'my-sensor/example/package.json')));
  assert.equal(example.expo.autolinking.nativeModulesDir, '..');
  assert.ok(example.expo.autolinking.searchPaths.includes('./modules'));
  assert.equal(example.dependencies['my-sensor'], undefined);
  assert.ok(
    fs.existsSync(path.join(root, 'my-sensor/harmony/library/src/main/ets/MySensorModule.ets'))
  );
  assert.equal(fs.existsSync(path.join(root, 'my-sensor/harmony/upstream.txt')), false);
  assert.ok(fs.existsSync(path.join(root, 'my-sensor/harmony/.npmignore')));
  for (const file of [
    'android/src/main/java/expo/modules/mysensor/MySensorModule.kt',
    'ios/MySensorModule.swift',
    'ios/MySensor.podspec',
    'example/App.tsx',
    'src/index.ts',
  ]) {
    assert.ok(fs.existsSync(path.join(root, 'my-sensor', file)), file);
  }
  const legacy = run('legacy-clock', '--standalone', '--platform', 'harmony');
  assert.equal(legacy.status, 0, legacy.stderr);
  const ets = path.join(root, 'legacy-clock/harmony/library/src/main/ets/LegacyClockModule.ets');
  const original = fs.readFileSync(ets, 'utf8');
  const extended = run('add-platform-support', 'legacy-clock', '--platform', 'ios', 'android');
  assert.equal(extended.status, 0, extended.stderr);
  assert.equal(fs.readFileSync(ets, 'utf8'), original);
  const config = JSON.parse(
    fs.readFileSync(path.join(root, 'legacy-clock/expo-module.config.json'))
  );
  assert.deepEqual(config.platforms, ['harmony', 'apple', 'android']);
  assert.deepEqual(config.android.modules, ['expo.modules.legacyclock.LegacyClockModule']);
  assert.deepEqual(config.apple.modules, ['LegacyClockModule']);
  write(path.join(root, 'package.json'), {
    dependencies: { expo: 'npm:@expo-rnoh/expo@57.0.34-oh.1' },
  });
  const local = run('clock', '--full-example');
  assert.equal(local.status, 0, local.stderr);
  const localPath = path.join(root, 'modules/clock');
  assert.equal(fs.existsSync(path.join(localPath, 'example')), false);
  assert.ok(fs.existsSync(path.join(localPath, 'harmony/src/main/ets/ClockView.ets')));
  assert.equal(fs.existsSync(path.join(localPath, 'harmony/library')), false);
  const android = run('relay', '--local', '--platform', 'android');
  assert.equal(android.status, 0, android.stderr);
  const relay = path.join(root, 'modules/relay');
  fs.appendFileSync(path.join(relay, '.gitignore'), 'custom/\n');
  const added = run('add-platform-support', 'modules/relay', '--platform', 'harmony');
  assert.equal(added.status, 0, added.stderr);
  assert.ok(fs.existsSync(path.join(relay, 'harmony/src/main/ets/RelayModule.ets')));
  assert.match(
    fs.readFileSync(path.join(relay, '.gitignore'), 'utf8'),
    /custom\/[\s\S]*harmony\/oh_modules\//
  );
  assert.ok(fs.existsSync(path.join(localPath, 'ios/ClockView.swift')));
  assert.ok(
    fs.existsSync(path.join(localPath, 'android/src/main/java/expo/modules/clock/ClockView.kt'))
  );
  assert.notEqual(run('clock').status, 0);
  assert.notEqual(run('../outside', '--local').status, 0);
  const meta = path.join(bundle, 'template.json');
  write(meta, { ...JSON.parse(fs.readFileSync(meta, 'utf8')), name: 'expo-module-template' });
  const invalid = run('foreign');
  assert.notEqual(invalid.status, 0);
  assert.match(invalid.stderr, /@expo-rnoh\/expo-module-template/);
  assert.equal(fs.existsSync(path.join(root, 'foreign')), false);
});

test('generated local ArkTS project has consistent npm, OHPM and autolinking identities', (t) => {
  const root = app(t);
  write(path.join(root, 'node_modules/expo-modules-core/package.json'), {
    name: '@expo-rnoh/expo-modules-core',
    version: '57.0.26-oh.1',
  });
  write(path.join(root, 'package.json'), { name: 'app', dependencies: { expo: '*' } });
  const dir = createModule(root, 'local-example');
  const read = (file) => JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8'));
  const native = read('harmony/oh-package.json5');
  assert.deepEqual(fs.readdirSync(path.join(dir, 'harmony')).sort(), [
    'Index.ets',
    'build-profile.json5',
    'hvigorfile.ts',
    'oh-package.json5',
    'src',
  ]);
  assert.equal(read('package.json').scripts, undefined);
  assert.equal(native.name, '@local/local-example');
  assert.equal(native.dependencies['@expo-rnoh/expo-modules-core'], '57.0.26-oh.1');
  assert.equal(native.version, read('package.json').version);
  assert.equal(read('harmony/build-profile.json5').modules, undefined);
  assert.equal(read('harmony/src/main/module.json5').module.name, 'local_example');
  assert.equal(read('harmony/src/main/module.json5').module.type, 'har');
  const [name] = read('expo-module.config.json').harmony.modules;
  assert.equal(name, 'LocalExampleModule');
  assert.match(
    fs.readFileSync(path.join(dir, 'harmony/src/main/ets/' + name + '.ets'), 'utf8'),
    /export class LocalExampleModule extends Module/
  );
  assert.throws(() => createModule(root, '../invalid'), /lowercase/);
  assert.throws(() => createModule(root, 'local-example'), /EEXIST/);
  assert.ok(fs.existsSync(path.join(dir, 'index.ts')));
  assert.deepEqual(read('expo-module.config.json').platforms, [
    'apple',
    'android',
    'harmony',
    'web',
  ]);
});
test('doctor identifies missing DevEco tools and an upstream SDK', () => {
  const errors = diagnose({
    tools: { hdc: null },
    sdk: null,
    packages: { expo: { version: '57.0.1', name: 'expo' } },
  });
  assert.equal(errors.length, 3);
});
test('test runner rejects stale, truncated, blocked and duplicated evidence', () => {
  const log = 'EXPO_CHECK_BEGIN current 1 1 1\nEXPO_CHECK PASS demo / F-01-001\nEXPO_CHECK_END 1';
  assert.equal(parseRun(log, 'old'), null);
  assert.equal(parseRun(log.split('EXPO_CHECK_END')[0], 'current'), null);
  assert.throws(() => parseRun(log.replace('PASS', 'BLOCKED'), 'current'));
  const { rows } = parseRun(log, 'current');
  assert.equal(validateReport({ rows }, 1), 1);
  assert.throws(() => validateReport({ rows: rows.concat(rows) }, 2), /Duplicate/);
});
test('Harmony build properties validate API ordering and preserve other profile fields', async (t) => {
  const projectRoot = app(t);
  const file = path.join(projectRoot, 'harmony/build-profile.json5');
  write(file, {
    app: {
      products: [
        { name: 'default', targetSdkVersion: '6.1.1(24)', compatibleSdkVersion: '6.0.1(21)' },
      ],
    },
  });
  const run = (targetSdkVersion) =>
    compileModsAsync(
      withBuildProperties({ name: 'demo', slug: 'demo' }, { harmony: { targetSdkVersion } }),
      { projectRoot, platforms: ['harmony'] }
    );
  await run('6.1.0(23)');
  const product = JSON.parse(fs.readFileSync(file)).app.products[0];
  assert.equal(product.name, 'default');
  assert.equal(product.targetSdkVersion, '6.1.0(23)');
  await assert.rejects(run('5.0.0(12)'), /exceeds/);
  assert.throws(() => run('invalid'));
});
test('patch-project generates an idempotent diff without altering the native tree or copying rawfiles', (t) => {
  const project = app(t);
  const host = path.join(project, 'harmony');
  const make = (dir, label) => {
    write(path.join(dir, 'AppScope/app.json5'), { label });
    write(path.join(dir, 'entry/src/main/resources/rawfile/config.json'), { hidden: label });
  };
  make(host, 'after');
  const patch = generate(project, (_root, _args, opts) => make(opts.destination, 'before'));
  assert.doesNotMatch(fs.readFileSync(patch, 'utf8'), /rawfile/);
  make(host, 'before');
  apply(project, host);
  apply(project, host);
  assert.equal(JSON.parse(fs.readFileSync(path.join(host, 'AppScope/app.json5'))).label, 'after');
});

test('unsigned HAP cache invalidates source, HAR and toolchain changes and rejects a corrupt entry', async (t) => {
  const root = app(t);
  const {
    fingerprint,
    transfer,
  } = require('../../packages/@expo/cli/src/run/harmony/hap-cache.cjs');
  const host = path.join(root, 'harmony');
  const file = path.join(host, 'entry/build/default/entry-default-unsigned.hap');
  const archive = path.join(root, 'sample.har');
  const provider = path.join(
    require('./companion/local.cjs')(path.resolve(__dirname, '../../apps/expo-example')).modules[
      '@expo/local-build-cache-provider'
    ].dir,
    'node'
  );
  write(path.join(host, 'entry/src/main/module.json5'), { version: 1 });
  fs.writeFileSync(archive, 'native');
  const key = () => fingerprint(host, { sample: archive }, ['debug']);
  const local = path.join(root, 'modules/sample/harmony/library');
  const localKey = () => fingerprint(host, { sample: local }, ['release']);
  write(path.join(local, 'src/main/ets/Sample.ets'), 'v1');
  const sourceHash = localKey();
  write(path.join(local, 'build/tmp'), 'ignored');
  assert.equal(localKey(), sourceHash);
  write(path.join(local, 'src/main/ets/Sample.ets'), 'v2');
  assert.notEqual(localKey(), sourceHash);
  const initial = key();
  write(file, { hap: 1 });
  assert.equal(key(), initial);
  assert.equal(await transfer('store', provider, root, file, initial), true);
  fs.writeFileSync(file, 'old');
  assert.equal(await transfer('restore', provider, root, file, initial), true);
  assert.deepEqual(JSON.parse(fs.readFileSync(file)), { hap: 1 });
  assert.notEqual(fingerprint(host, { sample: archive }, ['release']), initial);
  fs.writeFileSync(archive, 'native-2');
  assert.notEqual(key(), initial);
  fs.writeFileSync(archive, 'native');
  write(path.join(host, 'entry/src/main/module.json5'), { version: 2 });
  assert.notEqual(key(), initial);
  const dir = path.join(root, '.expo/build-cache');
  fs.appendFileSync(
    path.join(
      dir,
      fs.readdirSync(dir).find((s) => s.endsWith('.hap'))
    ),
    'bad'
  );
  assert.equal(await transfer('restore', provider, root, file, initial), false);
});

test('installer migrates old builder pins and scripts without overriding custom commands', (t) => {
  const { configure } = require('../../packages/install-expo-modules/bin/harmony.cjs');
  const root = app(t);
  const sdk = path.join(root, 'sdk');
  const fixture = Buffer.from('CLI archive');
  const sha256 = require('node:crypto').createHash('sha256').update(fixture).digest('hex');
  write(path.join(sdk, 'manifest.json'), { '@expo/cli': { file: 'cli.tgz', sha256 } });
  fs.writeFileSync(path.join(sdk, 'cli.tgz'), fixture);
  const pkg = {
    dependencies: {
      'react-native': '0.86.3',
      '@react-native-oh/react-native-harmony': '0.86.2',
      'harmony-tools': 'npm:@expo-rnoh/harmony-tools@57.0.0-oh.1',
    },
    pnpm: {
      overrides: { 'harmony-tools': 'file:../sdk/npm/expo-rnoh-harmony-tools-57.0.0-oh.1.tgz' },
    },
    scripts: { 'build:harmony': 'expo-rnoh build --dev-client' },
  };
  const file = path.join(root, 'package.json');
  write(file, pkg);
  const result = configure(root, sdk);
  assert.equal(result.dependencies['@expo/cli'], 'file:sdk/cli.tgz');
  assert.equal(result.scripts['build:harmony'], 'expo build:harmony --dev-client');
  assert.ok(!JSON.stringify(result).includes('harmony-tools'));
  pkg.dependencies['harmony-tools'] = 'file:../own-tools';
  pkg.scripts['build:harmony'] = 'node ./build.js';
  write(file, pkg);
  const custom = configure(root, sdk);
  assert.equal(custom.dependencies['harmony-tools'], 'file:../own-tools');
  assert.equal(custom.scripts['build:harmony'], 'node ./build.js');
});

test('installer pins local peers, refuses a mismatched archive and leaves dry-run input untouched', (t) => {
  const { configure } = require('../../packages/install-expo-modules/bin/harmony.cjs');
  const root = app(t);
  const sdk = path.join(root, 'sdk');
  const file = path.join(root, 'package.json');
  const pkg = {
    name: 'demo',
    scripts: { harmony: 'existing' },
    dependencies: { 'react-native': '0.86.3', '@react-native-oh/react-native-harmony': '0.86.2' },
  };
  write(file, pkg);
  const bytes = Buffer.from('test archive');
  const sha256 = require('node:crypto').createHash('sha256').update(bytes).digest('hex');
  write(path.join(sdk, 'manifest.json'), { 'expo-constants': { file: 'fixture.tgz', sha256 } });
  fs.writeFileSync(path.join(sdk, 'fixture.tgz'), bytes);
  const configured = configure(root, sdk);
  assert.equal(configured.dependencies['expo-constants'], 'file:sdk/fixture.tgz');
  assert.equal(configured.scripts.harmony, 'existing');
  assert.deepEqual(JSON.parse(fs.readFileSync(file)), pkg);
  fs.appendFileSync(path.join(sdk, 'fixture.tgz'), 'bad');
  assert.throws(() => configure(root, sdk), /Invalid SDK archive/);
});
